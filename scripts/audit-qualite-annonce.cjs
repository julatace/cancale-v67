// ════════════════════════════════════════════════════════════════════════════
//  LA NOTE D'UNE ANNONCE (22 déc., concurrents-vinted) — src/qualiteAnnonce.js EXÉCUTÉ :
//  six points (photos, titre, description, marque, taille, état) jugés sur ce qui est LU ; un point pas lu n'entre pas dans la
//  note ; moins de 3 points lus ⇒ pas de note ; la note ne lit ni le prix ni d'autres vendeurs ; une phrase par point en 5 langues ;
//  « À compléter » porte la note de chaque annonce et la moyenne.
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'qualiteAnnonce.js');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');

async function juger(fichier) {
  const { qualiteAnnonce: Q, moyenneQualite } = await import(pathToFileURL(fichier).href + '?t=' + Math.random());
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const tous = { marque: true, taille: true, etat: true };
  const parfaite = { nPhotos: 6, titre: 'Nike Air Max 90 blanche taille 42', desc: 'x'.repeat(120), marque: 'Nike', taille: '42', etat: 'Très bon état', champsLus: tous };
  let r = Q(parfaite);
  ok(r && r.note === 5 && r.lus === 6, `annonce complète : ${r && r.note}`);
  r = Q({ ...parfaite, nPhotos: 2, desc: 'courte' });
  ok(r.note === 3.3 && r.points.filter((p) => !p.ok).map((p) => p.cle).join() === 'photos,description', `deux points manqués : ${r.note}`);
  r = Q({ ...parfaite, titre: 'Nike' });
  ok(r.points.find((p) => p.cle === 'titre').ok === false, 'titre trop court accepté');
  r = Q({ ...parfaite, titre: 'x'.repeat(101) });
  ok(r.points.find((p) => p.cle === 'titre').ok === false, 'titre trop long accepté');
  // Pas lu ⇒ hors de la note (ni gagné ni perdu).
  r = Q({ titre: 'Nike Air Max 90 blanche taille 42', desc: 'x'.repeat(120), nPhotos: 6 });
  ok(r.lus === 3 && r.note === 5 && r.pasSu.join() === 'marque,taille,etat', 'marque/taille/état pas lus comptés');
  r = Q({ ...parfaite, marque: '', champsLus: { marque: false, taille: true, etat: true } });
  ok(!r.points.some((p) => p.cle === 'marque'), 'marque jamais lue comptée comme manquée');
  r = Q({ ...parfaite, marque: '' });
  ok(r.points.find((p) => p.cle === 'marque').ok === false, 'marque lue vide non vue');
  r = Q({ nPhotos: 3, titre: 'Nike Air Max 90 blanche 42' });
  ok(r.note === null, 'note posée sur 2 points lus');
  ok(Q(null) === null, 'rien : une note');
  ok(Q({ ...parfaite, descLen: 10, desc: undefined }).points.find((p) => p.cle === 'description').ok === false, 'descLen lu non pris');
  // Le prix ne change rien.
  ok(Q({ ...parfaite, prix: 1 }).note === Q({ ...parfaite, prix: 9999 }).note, 'le prix change la note');
  const m = moyenneQualite([parfaite, { ...parfaite, nPhotos: 2, desc: 'courte' }, { nPhotos: 1 }]);
  ok(m.n === 2 && m.moyenne === 4.2, `moyenne : ${m.moyenne} sur ${m.n}`);
  return pb;
}

function cablage() {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const reg = fs.readFileSync(SRC, 'utf8').replace(/\/\/.*$/gm, '');
  ok(!/\bprix\b|price|vendeurs?\b/i.test(reg), 'la règle lit le prix ou d’autres vendeurs');
  ok(/qualite:\s*qualiteAnnonce\(a\)/.test(lire('src/annoncesACompleter.js')) && /moyenneQualite\(/.test(lire('src/annoncesACompleter.js')), '« À compléter » ne porte pas la note');
  const v = lire('src/AnnoncesACompleter.jsx');
  ok(/data-ac-note=/.test(v) && /data-ac-note-moyenne=/.test(v) && /tr\('qa\.p\.' \+ p\.cle\)/.test(v), 'la vue n’écrit pas la note et ses phrases');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/concurrents.js`);
    for (const k of ['photos', 'titre', 'description', 'marque', 'taille', 'etat']) ok(t.includes(`"qa.p.${k}"`), `${l} : phrase qa.p.${k} absente`);
  }
  return pb;
}

const MUTATIONS = [
  ['pas lu = manqué', (t) => t.replace("poser(cle, lus[cle] === true ? !vide(val) : null)", 'poser(cle, lus[cle] === true ? !vide(val) : false)')],
  ['note sans minimum de points', (t) => t.replace('if (points.length < QUALITE_MIN_LUS)', 'if (false)')],
  ['photos sans seuil', (t) => t.replace('n >= QUALITE_MIN_PHOTOS', 'n >= 0')],
  ['titre sans plafond', (t) => t.replace(' && l <= QUALITE_TITRE_MAX', '')],
  ['moyenne avec les sans-note', (t) => t.replace('if (q && q.note != null) { s += q.note; n++; }', 'if (q) { s += q.note || 0; n++; }')],
];

(async () => {
  let pb = [...await juger(SRC), ...cablage()];
  if (process.argv.includes('--mutation')) {
    const t0 = fs.readFileSync(SRC, 'utf8');
    for (const [nom, f] of MUTATIONS) {
      const t1 = f(t0);
      if (t1 === t0) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-')), fi = path.join(d, 'qualiteAnnonce.js');
      fs.writeFileSync(fi, t1);
      const r = await juger(fi).catch((e) => [String(e)]);
      fs.rmSync(d, { recursive: true, force: true });
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-qualite-annonce\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-qualite-annonce : note sur les points LUS, une phrase par point, ni prix ni autres vendeurs');
})();
