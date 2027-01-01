// ═══════════════════════════════════════════════════════════
//  AUDIT — PHOTOS GUIDÉES (9 déc., lot photos-guidees)
//  Julien : à la prise de photo d'un article, l'appareil montre un cadre fantôme pour chaque vue attendue (sneakers : face,
//  côté, arrière, semelle, étiquette, défauts ; une autre catégorie : SA liste, en mots génériques), une vue à la fois, le nom
//  de la vue et « il manque : … ». Sans IA : seules les vues PRISES comptent, jamais le contenu de la photo.
//  La logique (src/photosGuidees.js) est EXÉCUTÉE telle quelle (import du vrai module) :
//   C. catégorie : sneakers ⇒ les six vues dans l'ordre ; un vendeur « autre », plusieurs catégories, une catégorie sans liste ⇒
//      les vues génériques (aucun mot de chaussure) ; une catégorie avec sa liste (livres, vêtements) ⇒ la sienne ;
//   S. suite : chaque prise sans choix vise la 1re vue pas prise ; « il manque » = les vues OBLIGATOIRES pas prises, dans
//      l'ordre (les défauts, facultatifs, n'y sont jamais) ; tout pris ⇒ « En plus » ;
//   O. ordre rendu : par vue (la 1re = la couverture), dans une vue par ordre de prise, « En plus » à la fin — même si les
//      vues ont été prises dans le désordre ;
//   R. reprendre une vue déjà prise : la nouvelle la remplace, l'ancienne passe « En plus » (jamais jetée) ;
//   D. les défauts choisis restent la vue en cours (plusieurs photos) ; une vue unique choisie rend la main à la suivante ;
//   A. (12 déc. soir : RENVERSÉ) l'appareil (src/enAttente/Rafale.jsx) n'a plus de guide, rend ses photos dans l'ordre de prise ; l'écran d'un nouvel article lui passe les
//      vues du vendeur ; caméra refusée / absente ⇒ la photothèque reste proposée ; aucun envoi vers un site depuis l'appareil ;
//   T. chaque vue de chaque liste a son nom dans les cinq langues (tr) ; « Quoi de neuf » porte la ligne.
//  `--prouve` : chaque règle réaffaiblie (ordre de prise, défauts dans « il manque », ancienne photo jetée, catégorie ignorée,
//  appareil rendu dans l'ordre de prise, vues non passées) ⇒ l'audit DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return null; } };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function charger(source) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-pg-'));
  const f = path.join(d, 'photosGuidees.mjs'); fs.writeFileSync(f, source);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
}
async function chargerLangue(l) {
  const f = path.join(R, 'src', 'i18n', 'langues', l, 'enAttente.js');
  try { return (await import(pathToFileURL(f).href)).default || {}; } catch (_) { return null; }
}

async function verifier(src, ecrire) {
  let rouges = 0, verts = 0;
  const dit = (ok, quoi, d) => { if (ok) { verts++; if (ecrire) console.log('  ✅ ' + quoi); } else { rouges++; if (ecrire) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 500) : '')); } };
  if (!src.module) { dit(false, 'src/photosGuidees.js existe'); return { rouges, verts }; }
  let M = null;
  try { M = await charger(src.module); } catch (e) { dit(false, 'le module se charge', String(e && e.message)); return { rouges, verts }; }
  const need = ['vuesPour', 'categorieGuidee', 'etatGuide', 'poserPrise', 'ordonnerPrises', 'vuesManquantes', 'vueSuivante', 'choixApresPrise', 'VUE_EN_PLUS', 'VUES_GENERIQUES', 'VUES_PAR_CATEGORIE'];
  const manquants = need.filter((k) => !(k in M));
  dit(!manquants.length, 'le module exporte la logique des vues', manquants);
  if (manquants.length) return { rouges, verts };
  const ids = (l) => l.map((v) => v.id);
  const PLUS = M.VUE_EN_PLUS;

  // C — catégorie
  const sn = M.vuesPour({ vend: 'sneakers' });
  dit(JSON.stringify(ids(sn)) === JSON.stringify(['face', 'cote', 'arriere', 'semelle', 'etiquette', 'defauts']), 'C. sneakers : face, côté, arrière, semelle, étiquette, défauts — dans cet ordre', ids(sn));
  dit(sn.find((v) => v.id === 'defauts').facultative === true && sn.filter((v) => v.facultative).length === 1, 'C. les défauts sont facultatifs (seuls)');
  dit(JSON.stringify(ids(M.vuesPour({ vend: 'sneakers', categories: ['sneakers'] }))) === JSON.stringify(ids(sn)), 'C. catégorie « sneakers » cochée ⇒ la même liste');
  const gen = ids(M.VUES_GENERIQUES);
  const chaussure = /semelle|chaussure|pointure|lacet/i;
  dit(!gen.some((id) => chaussure.test(id)) && gen.length >= 4, 'C. les vues génériques ne parlent pas de chaussure', gen);
  dit(JSON.stringify(ids(M.vuesPour({ vend: 'autre' }))) === JSON.stringify(gen), 'C. vendeur « autre » sans catégorie ⇒ générique');
  dit(JSON.stringify(ids(M.vuesPour({ vend: 'sneakers', categories: ['sneakers', 'vetements'] }))) === JSON.stringify(gen), 'C. plusieurs catégories ⇒ générique (rien deviné)');
  dit(JSON.stringify(ids(M.vuesPour({ vend: 'autre', categories: ['beaute'] }))) === JSON.stringify(gen), 'C. catégorie sans liste ⇒ générique');
  const liv = ids(M.vuesPour({ vend: 'autre', categories: ['livres'] }));
  dit(liv[0] === 'couverture' && !liv.includes('semelle') && JSON.stringify(liv) !== JSON.stringify(gen), 'C. livres ⇒ SA liste (couverture d’abord)', liv);
  const vet = ids(M.vuesPour({ vend: 'autre', categories: ['vetements'] }));
  dit(vet.includes('etiquette') && !vet.includes('semelle') && JSON.stringify(vet) !== JSON.stringify(gen), 'C. vêtements ⇒ SA liste', vet);
  dit(M.vuesPour({}) && JSON.stringify(ids(M.vuesPour({}))) === JSON.stringify(gen), 'C. rien su ⇒ générique');

  // S — suite et « il manque »
  let p = []; const vus = [], manques = [];
  for (let i = 0; i < 8; i++) { const e = M.etatGuide(sn, p); vus.push(e.enCours); manques.push(e.manque.join(',')); p = M.poserPrise(sn, p, { cle: 'k' + i }, e.enCours); }
  dit(JSON.stringify(vus) === JSON.stringify(['face', 'cote', 'arriere', 'semelle', 'etiquette', 'defauts', PLUS, PLUS]), 'S. chaque prise vise la 1re vue pas prise, puis « En plus »', vus);
  dit(manques[0] === 'face,cote,arriere,semelle,etiquette' && manques[3] === 'semelle,etiquette' && manques[5] === '' && !manques.some((m) => m.includes('defauts')),
    'S. « il manque » = les obligatoires pas prises, dans l’ordre, jamais les défauts', manques);
  dit(M.etatGuide(sn, p).manque.length === 0 && p.length === 8, 'S. tout pris : rien ne manque, 8 photos gardées');
  dit(M.etatGuide(sn, []).rang === 0 && M.etatGuide(sn, [], 'semelle').rang === 3, 'S. le rang de la vue affichée (1/6, 4/6)');
  dit(M.etatGuide(sn, [], 'inconnue').enCours === 'face', 'S. une vue inconnue n’est jamais affichée');

  // O — ordre rendu
  let q = [];
  q = M.poserPrise(sn, q, { cle: 'a' }, 'semelle');
  q = M.poserPrise(sn, q, { cle: 'b' }, M.etatGuide(sn, q).enCours);   // face
  q = M.poserPrise(sn, q, { cle: 'c' }, 'defauts');
  q = M.poserPrise(sn, q, { cle: 'd' }, 'defauts');
  q = M.poserPrise(sn, q, { cle: 'e' }, 'cote');
  q = M.poserPrise(sn, q, { cle: 'x' }, PLUS);
  const ord = M.ordonnerPrises(sn, q).map((x) => x.cle).join('');
  dit(ord === 'beacdx', 'O. rendu dans l’ordre des vues (face en couverture), défauts dans leur ordre, « En plus » à la fin', ord);
  dit(M.ordonnerPrises(sn, q).length === q.length, 'O. aucune photo perdue à l’ordonnancement');

  // R — reprendre une vue
  let r = M.poserPrise(sn, [], { cle: 'f1' }, 'face');
  r = M.poserPrise(sn, r, { cle: 'f2' }, 'face');
  dit(r.length === 2 && r.find((x) => x.cle === 'f2').vue === 'face' && r.find((x) => x.cle === 'f1').vue === PLUS, 'R. reprise : la nouvelle remplace, l’ancienne passe « En plus » (jamais jetée)', r);
  const r2 = M.poserPrise(sn, M.poserPrise(sn, [], { cle: 'd1' }, 'defauts'), { cle: 'd2' }, 'defauts');
  dit(r2.filter((x) => x.vue === 'defauts').length === 2, 'R. les défauts gardent plusieurs photos');

  // D — vue choisie
  dit(M.choixApresPrise(sn, 'defauts') === 'defauts' && M.choixApresPrise(sn, 'semelle') === null && M.choixApresPrise(sn, null) === null, 'D. défauts choisis : on reste ; vue unique : la suivante');
  const apres = M.poserPrise(sn, [], { cle: 's' }, 'semelle');
  dit(M.etatGuide(sn, apres, M.choixApresPrise(sn, 'semelle')).enCours === 'face', 'D. après la semelle choisie, la 1re vue pas prise (face)');

  // A — l'appareil et l'écran
  const raf = sansCommentaires(src.raf), ea = sansCommentaires(src.ea);
  // ⚠️ (12 déc. soir, studio-qualite — Julien : « Toujours le même pb de merde ») l'appareil n'a PLUS de guide du tout : ni
  // cadre fantôme, ni bande de vues, ni « il manque » ; les photos reviennent dans l'ordre de prise (la 1re = la couverture).
  const corpsRendus = (/const blobsRendus = \(\) => ([^\n]*)/.exec(raf) || [])[1] || '';
  dit(/refPrises\.current\.map\(\(p\) => p\.blob\)/.test(corpsRendus) && !/ordonnerPrises|photosGuidees|CadreFantome|data-pg-|tr\('pg\./.test(raf), 'A. (12 déc.) l’appareil n’a plus de guide : ordre de prise, ni cadre fantôme ni « il manque »', corpsRendus.slice(0, 200));
  dit(/if \(l\.length\) terminer\(l\);/.test(raf) && /onTerminer\(\[\.\.\.blobsRendus\(\), \.\.\.plus\]\)/.test(raf) && /data-ea-raf-choisir/.test(raf) && /'refus'/.test(raf) && /'absente'/.test(raf), 'A. caméra refusée / absente : dit, et la photothèque reste proposée');
  dit(!/fetch\(|publier|chrome\.runtime|sendMessage/i.test(raf.replace(/onPublier|ea\.raf/g, '')), 'A. l’appareil n’envoie rien à un site');
  // ⚠️ (12 déc., studio-qualite — Julien : « arrête de supposer des chaussures », « aucun tutoriel ») : RENVERSÉ. Aucun appareil
  // n'impose plus de vues : le nouvel article ouvre l'appareil SANS guide, et le studio (src/atelier/) n'importe plus ce module.
  // (23 déc., créer-une-annonce) Le nouvel article ouvre l'appareil du Studio (`<ViseurStudio`), sans aucun guide de vues.
  dit((/guide=\{null\}/.test(ea) || (/<ViseurStudio /.test(ea) && !/<ViseurStudio[^>]*\bguide=/.test(ea))) && !/guide=\{guideVues\}|vuesPour\(/.test(ea) && !/photosGuidees|CadreFantome|vuesPour/.test(src.studio || '') && !/photosGuidees|vuesPour/.test(src.atelier || ''),
    'A. (12 déc.) aucun appareil n’impose de vues : nouvel article sans guide, studio sans photosGuidees');

  // T — textes
  const toutesVues = new Set([...Object.values(M.VUES_PAR_CATEGORIE).flat().map((v) => v.id), ...gen, PLUS]);
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = src.langues[l];
    const sans = t ? [...toutesVues].filter((id) => !t['pg.vue.' + id]).concat(['pg.manque', 'pg.complet', 'pg.vueN', 'pg.choisir', 'pg.prise', 'pg.bande', 'pg.terminer'].filter((k) => !t[k])) : ['(fichier)'];
    dit(!sans.length, `T. ${l} : chaque vue et chaque phrase a son texte`, sans);
  }
  dit(/id: 'photos-guidees'/.test(src.neuf || ''), 'T. « Quoi de neuf » porte la ligne photos-guidees');
  return { rouges, verts };
}

(async () => {
  const langues = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) langues[l] = await chargerLangue(l);
  const src = { module: lire('src/photosGuidees.js'), raf: lire('src/enAttente/Rafale.jsx'), ea: lire('src/enAttente/EnAttente.jsx'), studio: lire('src/atelier/Studio.jsx'), atelier: lire('src/atelier/Atelier.jsx'), neuf: lire('src/nouveautes.js'), langues };
  if (!PROUVE) {
    console.log('Audit — photos guidées');
    const { rouges, verts } = await verifier(src, true);
    console.log(`\n${rouges ? '❌' : '✅'} ${verts} vert(s), ${rouges} rouge(s)`);
    process.exit(rouges ? 1 : 0);
  }
  const MUTATIONS = [
    ['ordre de prise au lieu des vues', (s) => ({ ...s, module: (s.module || '').replace('.sort((a, b) => (a.r - b.r) || (a.i - b.i))', '.sort((a, b) => a.i - b.i)') })],
    ['défauts dans « il manque »', (s) => ({ ...s, module: (s.module || '').replace('.filter((v) => !v.facultative && !faites.has(v.id))', '.filter((v) => !faites.has(v.id))') })],
    ['ancienne photo jetée à la reprise', (s) => ({ ...s, module: (s.module || '').replace("(v && !v.plusieurs && p.vue === cible ? { ...p, vue: VUE_EN_PLUS } : p));", "(p)).filter((p) => !(v && !v.plusieurs && p.vue === cible));") })],
    ['catégorie ignorée', (s) => ({ ...s, module: (s.module || '').replace("export const vuesPour = (profil = {}) => { const c = categorieGuidee(profil);", "export const vuesPour = (profil = {}) => { const c = 'sneakers';") })],
    ['(12 déc. soir) guide remis dans l’appareil', (s) => ({ ...s, raf: (s.raf || '') + "\nimport { ordonnerPrises } from '../photosGuidees.js';" })],
    ['(12 déc.) vues remises au nouvel article', (s) => ({ ...s, ea: (s.ea || '').includes('guide={null}') ? s.ea.replace('guide={null}', 'guide={guideVues}') : (s.ea || '').replace('<ViseurStudio ouvert ', '<ViseurStudio ouvert guide={guideVues} ') })],
    ['(12 déc.) guide remis dans le studio', (s) => ({ ...s, studio: (s.studio || '') + "\nimport { vuesPour } from '../photosGuidees.js';" })],
    ['(12 déc. soir) cadre fantôme remis', (s) => ({ ...s, raf: (s.raf || '').replace('<div className="ea-raf-vue">', '<div className="ea-raf-vue"><CadreFantome forme="semelle"/>') })],
  ];
  let tout = true;
  for (const [nom, f] of MUTATIONS) {
    const m = f(src);
    if (JSON.stringify(m) === JSON.stringify(src)) { console.log(`  ❌ mutation « ${nom} » non appliquée`); tout = false; continue; }
    const { rouges } = await verifier(m, false);
    console.log(rouges ? `  ✅ mutation « ${nom} » : ${rouges} rouge(s)` : `  ❌ mutation « ${nom} » : rien n'a rougi`);
    if (!rouges) tout = false;
  }
  console.log(tout ? '\n✅ l\'audit sait échouer' : '\n❌ une mutation passe');
  process.exit(tout ? 0 : 1);
})();
