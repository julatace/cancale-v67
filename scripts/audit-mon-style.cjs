#!/usr/bin/env node
// Audit : « MON STYLE » (30 déc. 2026, lot creation-parfaite). Julien : « qu'on puisse envoyer des exemples pour que l'IA apprenne ».
// La RÈGLE (src/monStyle/regles.js) EXÉCUTÉE sur des exemples INVENTÉS :
//   F  sa FORME est recopiée : l'ordre des lignes, les emoji, ses phrases qui reviennent, ses hashtags, les séparateurs du titre ;
//   I  jamais un fait inventé : une taille inconnue n'est PAS écrite (aucun chiffre de ses exemples) et elle est DITE (`manque`) ;
//      un défaut d'UN exemple (« petite tache au talon ») n'est pas recopié sur un autre article ; ses défauts à lui, toujours ;
//   S  la réponse de l'IA du navigateur n'est prise que SÛRE : un chiffre, une marque ou une couleur qui n'est pas dans ses faits ⇒ refusée ;
//   V  rien ne sert avant SA validation (`styleValide`) ; la porte est UNE fonction (`monStylePermis`) ;
//   K  aucune clé, aucun serveur : src/monStyle/ n'appelle ni fetch ni /api/, n'importe pas iaEnLigne ; l'IA passe par src/iaNavigateur.js ;
//   Y  `vrm_mon_style` est synchronisé avec SON compte (SYNC_KEYS de src/App.jsx).
// `--mutation` : réaffaiblit chaque règle dans une copie et vérifie que l'audit rougit.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = path.join(__dirname, '..', 'node_modules');
const esbuild = require(path.join(NM, 'esbuild'));

function charger(racine) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-mon-style-')), 'r.cjs');
  esbuild.buildSync({ entryPoints: [path.join(racine, 'src', 'monStyle', 'regles.js')], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error' });
  delete require.cache[out]; return require(out);
}
const EX = [
  { titre: 'Nike Air Max 90 Blanc T42 🔥', description: '👟 Nike Air Max 90\n📏 Taille 42\n✨ Très bon état\nPetite tache au talon\n📦 Envoi rapide et soigné\n#nike #sneakers', faits: { marque: 'Nike', taille: '42', etat: 'Très bon état' } },
  { titre: 'Adidas Samba Noir T41 🔥', description: '👟 Adidas Samba\n📏 Taille 41\n✨ Neuf avec étiquette\n📦 Envoi rapide et soigné\n#adidas #sneakers', faits: { marque: 'Adidas', taille: '41', etat: 'Neuf avec étiquette' } },
];
const MARQUES = ['Nike', 'Adidas', 'New Balance', 'Asics', 'Jordan', 'Salomon'];
function verifier(racine, dire) {
  let ko = 0; const dit = (ok, quoi, d) => { if (!ok) ko++; if (dire) console.log((ok ? '✅ ' : '❌ ') + quoi + (ok ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
  let M; try { M = charger(racine); } catch (e) { dit(false, 'la règle se charge', String(e.message)); return ko; }
  const st = M.analyserStyle(EX, { marques: MARQUES });
  const a = M.ecrireDansSonStyle({ marque: 'Asics', modele: 'Gel-Kayano 14', taille: '43', couleur: 'Gris', etat: 'neuf avec étiquette', defauts: 'Légère trace sur la semelle.' }, st);
  const L = String(a && a.description || '').split('\n');
  dit(a && a.titre === 'Asics Gel-Kayano 14 Gris T43 🔥', 'F le titre suit sa forme (marque modèle couleur T taille 🔥)', a && a.titre);
  dit(L[0] === '👟 Asics Gel-Kayano 14' && L[1] === '📏 Taille 43' && /^✨ /.test(L[2] || '') && L.includes('📦 Envoi rapide et soigné') && L[L.length - 1] === '#asics #sneakers',
    'F la description suit l’ordre de ses lignes, ses emoji, sa phrase qui revient, ses hashtags', L);
  dit(L.includes('Légère trace sur la semelle.') && !/tache au talon/i.test(a && a.description), 'I SES défauts écrits ; le défaut d’UN exemple jamais recopié', L);
  const b = M.ecrireDansSonStyle({ marque: 'New Balance', modele: '550', couleur: 'Vert', etat: 'très bon état' }, st);
  const chiffres = (x) => (String(x || '').match(/\d+/g) || []).filter((d) => d !== '550');
  dit(b && !chiffres(b.titre).length && !chiffres(b.description).length && !/Taille|\bT\b/.test(b.titre + '\n' + b.description) && (b.manque || []).includes('taille'),
    'I taille inconnue ⇒ pas écrite (ni chiffre, ni « Taille »), et dite', b);
  dit(b && /^New Balance 550 /.test(b.titre) && b.description.includes('#newbalance'), 'F ses faits à LUI (marque, modèle, hashtag de sa marque)', b);
  const f = { marque: 'Asics', modele: 'Gel-Kayano 14', taille: '43', couleur: 'Gris' };
  dit(M.reponseSure({ titre: 'Asics Gel-Kayano 14 Gris T43', description: 'Taille 43' }, f, { marques: MARQUES }) !== null, 'S une réponse fidèle est prise');
  dit(M.reponseSure({ titre: 'Asics Gel-Kayano 14 Gris T44', description: '' }, f, { marques: MARQUES }) === null, 'S un chiffre inventé ⇒ refusée');
  dit(M.reponseSure({ titre: 'Asics Gel-Kayano 14 comme Nike', description: '' }, f, { marques: MARQUES }) === null, 'S une autre marque ⇒ refusée');
  dit(M.reponseSure({ titre: 'Asics Gel-Kayano 14 Noir T43', description: '' }, f, { marques: MARQUES }) === null, 'S une autre couleur ⇒ refusée');
  const r = M.rangerStyle(EX, { marques: MARQUES });
  dit(!M.styleValide(r) && !!M.styleValide(M.rangerStyle(EX, { marques: MARQUES, valide: true })), 'V rien ne sert avant SA validation');
  dit(M.monStylePermis({ iaPermise: false }).ia === false && M.monStylePermis({ iaPermise: true }).ia === true && M.monStylePermis({}).regles === true, 'V une seule porte, la règle toujours');
  const dossier = path.join(racine, 'src', 'monStyle'); const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([^:'"`])\/\/.*$/gm, '$1');
  const code = fs.existsSync(dossier) ? fs.readdirSync(dossier).filter((x) => /\.(jsx?)$/.test(x)).map((x) => sans(fs.readFileSync(path.join(dossier, x), 'utf8'))).join('\n') : '';
  dit(code && !/\bfetch\s*\(|['"`]\/api\/|iaEnLigne|sk-ant|api[_-]?key/i.test(code), 'K aucune clé, aucun serveur dans src/monStyle/');
  const app = fs.readFileSync(path.join(racine, 'src', 'App.jsx'), 'utf8'); const sk = /const SYNC_KEYS = \[([\s\S]*?)\];/.exec(app);
  dit(sk && /'vrm_mon_style'/.test(sans(sk[1])), 'Y vrm_mon_style synchronisé avec son compte (SYNC_KEYS)');
  return ko;
}
const MUTATIONS = [
  ['src/monStyle/regles.js', "if (!v) manque.add(c.replace('#', ''));", ''],
  ['src/monStyle/regles.js', "return manque.size > avant ? '\\u0000' : r;", 'return r;'],
  ['src/monStyle/regles.js', "if (!chiffresOk.has(n) && !chiffresOk.has(n.replace('.', ',')) && !chiffresOk.has(n.replace(',', '.'))) return null;", ''],
  ['src/monStyle/regles.js', "|lot\\b|", '|lot|'],
  ['src/monStyle/regles.js', "({ regles: true, ia: !!iaPermise })", '({ regles: true, ia: true })'],
  ['src/monStyle/regles.js', 'x.valide === true &&', ''],
  ['src/App.jsx', "  'vrm_mon_style',\n", ''],
];
if (process.argv.includes('--mutation')) {
  let rate = 0;
  for (const [f, a, b] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-mon-style-'));
    for (const g of ['src/monStyle', 'src/App.jsx']) fs.cpSync(path.join(R, g), path.join(tmp, g), { recursive: true });
    const p = path.join(tmp, f), t = fs.readFileSync(p, 'utf8');
    if (!t.includes(a)) { console.log('❌ mutation introuvable : ' + a.slice(0, 60)); rate++; continue; }
    fs.writeFileSync(p, t.replace(a, b)); const k = verifier(tmp, false);
    console.log((k ? '✅ rougit : ' : '❌ RESTE VERT : ') + a.slice(0, 70)); if (!k) rate++; fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(rate ? `\n❌ ${rate} mutation(s) non vue(s)` : '\n✅ chaque mutation rougit'); process.exit(rate ? 1 : 0);
}
const ko = verifier(R, true);
console.log(`\n${ko ? '❌' : '✅'} audit-mon-style : ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
