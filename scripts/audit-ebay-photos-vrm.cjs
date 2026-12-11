// Audit : « Photos préparées dans VRM » dans le formulaire eBay (11 déc., Julien : « prendre les photos que j'ai prises dans
// l'application que j'ai déjà préparée »). EXÉCUTE src/ebay/photosVrm.js (copie en .mjs) sur des jeux INVENTÉS :
//   · les dossiers récents : une ligne par N°, pages `_sN` écartées, du plus récent au plus ancien, l'article montré exclu,
//     « pas su » ⇒ null (jamais une liste vide) ;
//   · l'article connu : SES photos cochées seules dans SON ordre, jamais deux fois une photo déjà ajoutée ;
//   · la limite : un choix au-delà de la place est REFUSÉ et dit ; un départ trop long garde les premières et dit combien restent ;
//   · ranger : la 1re est la principale ;
//   · une photo illisible est COMPTÉE à part (dite), jamais perdue en silence ;
//   · jamais par ressemblance : le module ne lit ni titre, ni marque, ni taille (§2.4, §5) ;
//   · les textes en 5 langues, « article » jamais « paire ».
//   node scripts/audit-ebay-photos-vrm.cjs [--mutation]
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'ebay', 'photosVrm.js');
const MUTATIONS = {
  'pages-incluses': ["if (!id.startsWith(PREFIXE) || PAGE.test(id)) continue;", "if (!id.startsWith(PREFIXE)) continue;"],
  'pas-su-vide': ["if (!Array.isArray(rows)) return null;", "if (!Array.isArray(rows)) return [];"],
  'ordre-recents': ["out.sort((a, b) => (b.maj - a.maj) ||", "out.sort((a, b) => (a.maj - b.maj) ||"],
  'deja-recoche': ["filter((id) => id && !deja.has(id))", "filter((id) => id)"],
  'plein-ignore': ["if (l.length >= Math.max(0, places | 0)) return { choix: l, refus: 'plein' };", ""],
  'dehors-tu': ["dehors: Math.max(0, choix.length - p)", "dehors: 0"],
  'illisible-tue': ["if (f) { fichiers.push(f); ids.push(String(id)); } else illisibles.push(String(id));", "if (f) { fichiers.push(f); ids.push(String(id)); }"],
};
async function charger(mut) {
  let src = fs.readFileSync(SRC, 'utf8');
  if (mut) { const [a, b] = MUTATIONS[mut]; if (!src.includes(a)) throw new Error('mutation introuvable : ' + mut); src = src.replace(a, b); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ephv-'));
  const f = path.join(dir, 'photosVrm.mjs'); fs.writeFileSync(f, src);
  return import('file://' + f);
}
const cleNum = (n) => String(n).toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');
// Une vraie image JPEG minuscule (1×1), en dataURL comme le studio les range.
const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

async function juger(mut) {
  const M = await charger(mut);
  let ok = 0, ko = 0;
  const dit = (c, m, d) => { if (c) ok++; else ko++; if (!mut || !c) console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 240) : '')); };
  // Les dossiers récents.
  const rows = [
    { id: 'studio_photos_12', numero: '12', maj: '2026-12-10T10:00:00Z' },
    { id: 'studio_photos_12_s2', numero: '12', maj: '2026-12-11T09:00:00Z' },
    { id: 'studio_photos_B7', numero: 'B7', maj: '2026-12-11T08:00:00Z' },
    { id: 'studio_photos_3', numero: '3', maj: null },
    { id: 'autre_ligne', numero: '9', maj: '2026-12-11T11:00:00Z' },
  ];
  const r = M.recentsDe(rows, cleNum);
  dit(r && r.map((x) => x.cle).join() === 'B7,12,3', 'récents : une ligne par N°, pages _sN écartées, le plus récent d’abord, une date absente en dernier', JSON.stringify(r));
  dit(M.recentsDe(rows, cleNum, 12, '12').map((x) => x.cle).join() === 'B7,3', 'récents : l’article déjà montré en tête n’est pas redit');
  dit(M.recentsDe(null, cleNum) === null && M.recentsDe(undefined, cleNum) === null, 'récents : lecture ratée ⇒ null (pas su), jamais []');
  dit(M.recentsDe([], cleNum).length === 0, 'récents : rien de préparé ⇒ [] (lu, vide)');
  dit(M.recentsDe(Array.from({ length: 30 }, (_, i) => ({ id: 'studio_photos_' + i, maj: new Date(Date.UTC(2026, 11, 1, i)).toISOString() })), cleNum).length === M.RECENTS_MAX, 'récents : ' + M.RECENTS_MAX + ' au plus');
  // L'article connu.
  const P = [{ id: 'a', img: JPEG }, { id: 'b', img: JPEG }, { id: 'c', img: JPEG }];
  dit(M.choixDepart(P).join() === 'a,b,c', 'article connu : SES photos cochées seules, dans SON ordre (a = la principale)');
  dit(M.choixDepart(P, ['b']).join() === 'a,c', 'article connu : une photo déjà ajoutée n’est pas recochée (jamais deux fois)');
  dit(M.choixDepart(null).length === 0, 'article inconnu / pas lu : rien de coché');
  // La limite.
  let x = M.basculer(['a', 'b'], 'c', 2);
  dit(x.refus === 'plein' && x.choix.join() === 'a,b', 'limite : un choix au-delà de la place est refusé et dit', JSON.stringify(x));
  x = M.basculer(['a', 'b'], 'a', 2);
  dit(!x.refus && x.choix.join() === 'b', 'décocher libère la place');
  const bo = M.borner(['a', 'b', 'c'], 2);
  dit(bo.choix.join() === 'a,b' && bo.dehors === 1, 'départ trop long : les premières gardées, 1 dite dehors', JSON.stringify(bo));
  // Ranger.
  dit(M.deplacer(['a', 'b', 'c'], 'c', -1).join() === 'a,c,b' && M.deplacer(['a', 'b'], 'a', -1).join() === 'a,b', 'ranger : ‹ › d’une place ; la 1re ne remonte pas plus haut');
  // Les fichiers.
  const f = M.fichierDe(P[0]);
  dit(f && f.size > 0 && f.type === 'image/jpeg', 'une photo du dossier devient un fichier JPEG pour la file du formulaire', f && f.type);
  dit(M.fichierDe({ id: 'z', img: 'https://exemple.test/x.jpg' }) === null && M.fichierDe({ id: 'z', img: 'data:text/html;base64,PGI+' }) === null, 'une image qui n’est pas une photo du dossier ⇒ null');
  const fc = M.fichiersChoisis([...P, { id: 'casse', img: 'data:image/jpeg;base64,' }], ['c', 'casse', 'a']);
  dit(fc.ids.join() === 'c,a' && fc.fichiers.length === 2 && fc.illisibles.join() === 'casse', 'choisies : dans l’ordre choisi ; l’illisible comptée à part (dite)', JSON.stringify({ ids: fc.ids, ill: fc.illisibles }));
  // Jamais par ressemblance.
  const src = fs.readFileSync(SRC, 'utf8').replace(/\/\/.*$/gm, '');
  dit(!/title|titre|marque|brand|taille|size|ressembl|empreinte/i.test(src), 'aucune lecture de titre, marque, taille ou ressemblance : l’article est SON N°, le reste SON toucher');
  dit(!/select=data\b|select=\*/.test(src) && /select=id,numero:data->>numero/.test(src) && /p:data->photos->0->>img/.test(src), 'lectures projetées : jamais select=data sur tous les dossiers (§4.4)');
  if (!mut) {
    const C = fs.readFileSync(path.join(RACINE, 'src', 'ebay', 'ChoixPhotosVrm.jsx'), 'utf8');
    const cles = [...new Set([...C.matchAll(/tr\('(ephv\.[\w.]+)'/g)].map((m) => m[1]))];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const D = (await import('file://' + path.join(RACINE, 'src', 'i18n', 'langues', l, 'espaceEbay.js'))).default;
      const manque = cles.filter((k) => D[k] == null);
      dit(cles.length >= 15 && !manque.length, l + ' : chaque texte de la feuille traduit', manque.join(', '));
      const t = JSON.stringify(Object.entries(D).filter(([k]) => k.startsWith('ephv.')));
      dit(!/paire|pair\b|pares\b|paia|Paar/i.test(t), l + ' : « article », jamais « paire »');
    }
    dit(!/fetch\([^)]*\/api\//.test(C) && !/action:\s*'publish'/.test(C), 'la feuille ne publie rien et n’appelle aucune route : « Ajouter » confie les fichiers au formulaire');
  }
  return { ok, ko };
}
(async () => {
  if (process.argv.includes('--mutation')) {
    let rouges = 0;
    for (const m of Object.keys(MUTATIONS)) { const r = await juger(m); console.log((r.ko ? '✅ rouge  ' : '❌ VERT   ') + m + ' (' + r.ko + ' KO)'); if (r.ko) rouges++; }
    console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rougissent`);
    process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
  }
  const r = await juger(null);
  console.log(`\n${r.ok} ✅ · ${r.ko} ❌`);
  process.exit(r.ko ? 1 : 0);
})();
