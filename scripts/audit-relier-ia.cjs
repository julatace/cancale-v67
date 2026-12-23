// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « RELIER LES ACHATS — UN PEU D'IA, LE MOINS CHER POSSIBLE » (22 déc. 2026, lot achats-ia)
//  node scripts/audit-relier-ia.cjs [--mutation]
// ════════════════════════════════════════════════════════════════════════════
// Julien : « relier les achats, mettre un peu d'IA dedans, que ça me coûte le moins possible » ; « l'IA seulement sur le Chrome,
// sur téléphone on ne propose pas » ; « la date de retrait, les photos, les défauts, le titre, la marque, la taille, le prix ».
// Récit : docs/passation/2026-12-22-achats-ia.md. Ce que l'audit tient, en EXÉCUTANT src/relier/prochesRelier.js,
// src/relier/feuilleRelier.js et src/relier/departageAchat.js avec les vraies règles de lecture de l'app :
//   A  rien ne relie sans SON toucher : les modules ne relient ni n'écrivent ; le départage ne rend JAMAIS « meilleure » ni
//      « sûr », l'égalité reste dite (pas de duel) ; un candidat hors des suggestions n'est jamais ajouté par le départage ;
//   B  une MARQUE différente ⇒ jamais proposé ; une TAILLE différente ⇒ écarté (une taille absente d'un côté passe) ;
//      un DÉFAUT commun n'est pas un mot de modèle (« tache » seul ne rapproche pas deux modèles) ;
//   C  l'ORDRE DE COÛT : règles qui tranchent ⇒ aucune photo lue, aucune IA ; l'image qui tranche ⇒ aucune IA ; IA pas prête ⇒
//      jamais appelée ; aucune IA en ligne (`IA_EN_LIGNE` faux, aucun fetch ni /api/ dans le module) ;
//   D  le TÉLÉPHONE : l'IA de Chrome n'est jamais « prête » au doigt ni sur un petit écran (l'API n'est même pas interrogée) ;
//      sur ordinateur, seulement « available » (jamais un téléchargement lancé) ;
//   E  50 identiques ⇒ « à égalité », aucune mise en avant, même départagées ;
//   F  la DATE DE RETRAIT améliore le classement (retiré la veille de la mise en ligne devant retiré six semaines avant) ;
//      un défaut écrit des deux côtés aussi ; un prix cohérent aussi ;
//   G  le POURQUOI en une ligne : « retiré le …, mis en ligne le … » en tête, traduit en 5 langues ; « Photo la plus proche » ;
//   H  le branchement : la feuille ne départage que quand les règles hésitent ; l'app branche les DEUX feuilles ; l'app lit
//      l'IA par `iaChromePrete` (jamais `imageDisponible`, qui accepterait un téléchargement) ; la ligne de « Quoi de neuf ».
// `--mutation` : chaque règle affaiblie dans une copie de src/ doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');

const MUTS = {
  hesiteCascade: ['src/relier/departageAchat.js', 'if (!hesite || liste.length < 2) return res(\'regles\');', "if (liste.length < 2) return res('regles');"],
  imageTranche: ['src/relier/departageAchat.js', 'if (notes[0].s >= SEUIL_IMAGE && notes[0].s - notes[1].s >= ECART_IMAGE) return res(', 'if (false) return res('],
  pret: ['src/relier/departageAchat.js', "if (!pret) return res('aucune', ordre0, '', sims);", ''],
  telephone: ['src/relier/departageAchat.js', 'if (!surOrdinateur(w)) return false;', ''],
  telechargement: ['src/relier/departageAchat.js', "return a === 'available';", "return a === 'available' || a === 'downloadable';"],
  enLigne: ['src/relier/departageAchat.js', 'export const IA_EN_LIGNE = false;', 'export const IA_EN_LIGNE = true;'],
  marque: ['src/relier/prochesRelier.js', 'if (me ? !memeMarque(me, marque) : !titrePorteMarque(titre, marque)) continue;', ''],
  taille: ['src/relier/prochesRelier.js', 'if (tailleC && tailleE && tailleC !== tailleE) continue;', ''],
  defautMot: ['src/relier/prochesRelier.js', ' && !mq.has(w) && !MOT_DEFAUT.has(w));', ' && !mq.has(w));'],
  chrono: ['src/relier/prochesRelier.js', 'score += POIDS_PROCHES.chrono * Math.exp', 'score += 0 * Math.exp'],
  defaut: ['src/relier/prochesRelier.js', 'if (defaut) { score += POIDS_PROCHES.defaut;', 'if (defaut) { score += 0;'],
  prix: ['src/relier/prochesRelier.js', 'if (pVente >= pAchat) { score += POIDS_PROCHES.prix;', 'if (pVente >= pAchat) { score += 0;'],
  sur: ['src/relier/feuilleRelier.js', 'if (t) { t.departage = departage.etape;', 'if (t) { t.meilleure = true; t.departage = departage.etape;'],
  hesiteFeuille: ['src/relier/feuilleRelier.js', 'const hesite = !aMeilleure && suggestions.length >= 2', 'const hesite = false && suggestions.length >= 2'],
  ajoute: ['src/relier/feuilleRelier.js', "const t = suggestions.find((x) => cleDe(x.el) === String(departage.tete || ''));",
    "if (departage.tete && !suggestions.some((x) => cleDe(x.el) === String(departage.tete)) && parCle.has(String(departage.tete))) suggestions.unshift({ el: parCle.get(String(departage.tete)), morceaux: [] }); const t = suggestions.find((x) => cleDe(x.el) === String(departage.tete || ''));"],
  feuilleToujours: ['src/relier/FeuilleRelier.jsx', "if (!cleHesite || typeof departageur !== 'function' || !photoCible) return undefined;", "if (typeof departageur !== 'function' || !photoCible) return undefined;"],
  appTelechargement: ['src/ecrans/Comptabilite.jsx', 'pret: () => dep.iaChromePrete(),', 'pret: () => nav.imageDisponible(),'],
};

function lecture() {
  const APP = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
  const bout = (debut, fin) => { const a = APP.indexOf(debut); const b = APP.indexOf(fin, a); if (a < 0 || b < 0) throw new Error('introuvable : ' + debut); return APP.slice(a, b + fin.length); };
  const ctx = {};
  vm.runInNewContext([bout('const KNOWN_BRANDS=[', '];'), bout('function extractBrand(text){', '\n}'), bout('const COULEURS = {', '\n};'),
    bout('function extractColors(text){', '\n}'), bout('const KNOWN_MODELS = [', '];'), bout('function extractModel(text){', '\n}'), bout('function contientModele(t,k){', '\n}'),
    'this.extractBrand=extractBrand; this.extractColors=extractColors; this.extractModel=extractModel;'].join('\n'), ctx);
  return { marqueDe: ctx.extractBrand, couleursDe: ctx.extractColors, modeleDe: ctx.extractModel };
}

async function lancer(SRC, bavard = true) {
  let ok = 0, ko = 0;
  const dit = (c, m, d) => { if (c) ok++; else ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
  const lec = lecture();
  const imp = async (f) => import(pathToFileURL(path.join(SRC, f)).href + '?' + Math.random());
  let F, P, D;
  // (23 déc., intégration IA) « pas su » ferme l'IA (plan-regle.js `iaPermise`) : le banc publie une offre qui la comprend (19,99 €).
  try { await import(pathToFileURL(path.join(SRC, 'abonnement/porteIa.js')).href); (await import(pathToFileURL(path.join(SRC, 'abonnement/etatAbonnement.js')).href)).publierAbonnement({ ok: true, plan: 'pro', acces: true, statut: 'active' }); } catch (_) {}
  try { F = await imp('relier/feuilleRelier.js'); P = await imp('relier/prochesRelier.js'); D = await imp('relier/departageAchat.js'); }
  catch (e) { dit(false, 'les modules se chargent', String(e.message || e)); return { ok, ko }; }
  const J = 86400e3, T = Date.parse('2026-11-01T10:00:00');
  const ach = (cle, titre, extra = {}) => ({ cle, titre, photo: cle + '.jpg', prix: 40, t: T, tFrais: T + 4 * J, recuMs: T + 4 * J, recuSource: 'clic', lot: '', ...extra });
  const cles = (s) => s.suggestions.map((x) => x.el.cle);
  const src = (f) => sansCommentaires(fs.readFileSync(path.join(SRC, f), 'utf8'));

  // ── A. Rien ne relie sans son toucher ──
  {
    const mods = ['relier/departageAchat.js', 'relier/feuilleRelier.js', 'relier/prochesRelier.js'].map(src).join('\n');
    dit(!/relierAchat|localStorage|indexedDB|\bsave\(|modifierCle|withOwner|gesteVrm/.test(mods), 'A les modules de suggestion ne relient ni n’écrivent rien');
    const els = Array.from({ length: 4 }, (_, i) => ach('d' + i, 'Nike Dunk Low noir 42'));
    els.push(ach('hors', 'Nike Air Max 90 noir 42'));
    const cible = { titre: 'Nike Dunk Low noir', marque: 'Nike', taille: '42', photo: 'c.jpg', avantMs: T + 6 * J, enLigneMs: T + 6 * J };
    const s = F.sectionsRelier({ elements: els, cible, lecture: lec, maintenant: T + 7 * J });
    const s2 = F.sectionsRelier({ elements: els, cible, lecture: lec, maintenant: T + 7 * J, departage: { etape: 'image', ordre: ['d2', 'd0', 'd1', 'd3'], tete: 'd2' } });
    dit(s.hesite && cles(s2)[0] === 'd2' && s2.suggestions[0].departage === 'image', 'A la photo RE-CLASSE les suggestions quand les règles hésitent (la tête dit « Photo la plus proche »)', cles(s2));
    dit(s2.egalite === true && s2.suggestions.every((x) => !x.meilleure && !x.sur), 'A … sans jamais rendre une suggestion « meilleure » ni « sûre » : l’égalité reste dite, aucun duel', s2.suggestions.map((x) => [x.el.cle, x.meilleure]));
    const s3 = F.sectionsRelier({ elements: els, cible, lecture: lec, maintenant: T + 7 * J, departage: { etape: 'iaChrome', ordre: ['hors'], tete: 'hors' } });
    dit(!cles(s3).includes('hors'), 'A le départage n’ajoute jamais un achat que les règles ont écarté (Air Max sous une Dunk)', cles(s3));
  }

  // ── B. Marque, taille, défaut ──
  {
    const els = [ach('adidas', 'Adidas Dunk Low noir 42'), ach('nike43', 'Nike Dunk Low noir 43'), ach('nikeSans', 'Nike Dunk Low noir'), ach('tache', 'Nike Blazer tache 42')];
    const cible = { titre: 'Nike Dunk Low noir légère tache', marque: 'Nike', taille: '42', photo: 'c.jpg', avantMs: T + 6 * J, enLigneMs: T + 6 * J };
    const s = F.sectionsRelier({ elements: els, cible, lecture: lec, maintenant: T + 7 * J });
    dit(!cles(s).includes('adidas'), 'B une autre MARQUE n’est jamais proposée', cles(s));
    dit(!cles(s).includes('nike43') && cles(s).includes('nikeSans'), 'B une TAILLE différente écarte ; une taille qui manque d’un côté passe', cles(s));
    // Deux modèles inventés (inconnus de la liste des modèles de l'app : seul le mot commun pourrait les rapprocher).
    const c2 = { titre: 'Nike Zorblat tache', marque: 'Nike', taille: '42', photo: '', avantMs: T + 6 * J };
    dit(!cles(F.sectionsRelier({ elements: [ach('qmb', 'Nike Quimbo tache 42')], cible: c2, lecture: lec, maintenant: T + 7 * J })).includes('qmb'), 'B un défaut commun (« tache ») n’est pas un mot de modèle : Quimbo ≠ Zorblat');
  }

  // ── C. L'ordre de coût ──
  {
    const esp = () => ({ image: 0, pret: 0, comparer: 0 });
    const outils = (e, { sim = () => 0.9, pret = true, rep = { meme: 'A' } } = {}) => ({
      empreinteDe: async (u) => { e.image++; return { u }; }, similarite: (a, b) => sim(a.u, b.u),
      iaChrome: { pret: async () => { e.pret++; return pret; }, comparer: async () => { e.comparer++; return rep; } } });
    const cands = [{ cle: 'a', photo: 'a.jpg' }, { cle: 'b', photo: 'b.jpg' }, { cle: 'c', photo: 'c.jpg' }];
    let e = esp(); let r = await D.departager({ hesite: false, cible: { photo: 'x.jpg' }, candidats: cands, ...outils(e) });
    dit(r.etape === 'regles' && e.image === 0 && e.pret === 0 && e.comparer === 0, 'C les règles tranchent ⇒ aucune photo lue, aucune IA', { r: r.etape, e });
    e = esp(); r = await D.departager({ hesite: true, cible: { photo: 'x.jpg' }, candidats: cands, ...outils(e, { sim: (x, y) => (y === 'b.jpg' ? 0.95 : 0.7) }) });
    dit(r.etape === 'image' && r.tete === 'b' && e.image > 0 && e.pret === 0 && e.comparer === 0, 'C la photo tranche ⇒ l’IA n’est ni interrogée ni appelée', { r: r.etape, tete: r.tete, e });
    e = esp(); r = await D.departager({ hesite: true, cible: { photo: 'x.jpg' }, candidats: cands, ...outils(e, { pret: false }) });
    dit(r.etape === 'aucune' && e.comparer === 0, 'C photos à égalité, IA de Chrome pas prête ⇒ elle n’est jamais appelée (on s’arrête aux deux premières étapes)', { r: r.etape, e });
    e = esp(); r = await D.departager({ hesite: true, cible: { photo: 'x.jpg' }, candidats: cands, ...outils(e, { rep: { meme: 'B' } }) });
    dit(r.etape === 'iaChrome' && e.comparer === 1 && r.appels.enLigne === 0, 'C photos à égalité, IA de Chrome prête ⇒ UN tour, sur l’appareil, aucun appel en ligne', { r: r.etape, e, a: r.appels });
    e = esp(); r = await D.departager({ hesite: true, cible: { photo: 'x.jpg' }, candidats: cands, ...outils(e, { rep: { meme: 'peut-être' } }) });
    dit(r.etape === 'aucune', 'C une réponse de l’IA hors de la forme exigée ne classe rien', r.etape);
    const m = src('relier/departageAchat.js');
    dit(D.IA_EN_LIGNE === false && !/fetch\(|XMLHttpRequest|\/api\/|sendBeacon/.test(m), 'C aucune IA en ligne : `IA_EN_LIGNE` faux, ni fetch ni /api/ dans le module', D.IA_EN_LIGNE);
  }

  // ── D. Le téléphone ──
  {
    let demandes = 0;
    const fen = ({ grossier = false, largeur = 1440, dispo = 'available' } = {}) => ({ innerWidth: largeur, matchMedia: (q) => ({ matches: /coarse/.test(q) ? grossier : false }),
      LanguageModel: { create: async () => null, availability: async () => { demandes++; return dispo; } } });
    const tel = await D.iaChromePrete({ w: fen({ grossier: true, largeur: 390 }) });
    const tablette = await D.iaChromePrete({ w: fen({ grossier: true, largeur: 1366 }) });
    const petit = await D.iaChromePrete({ w: fen({ largeur: 800 }) });
    dit(!tel && !tablette && !petit && demandes === 0, 'D au téléphone (doigt ou petit écran), l’IA de Chrome n’est jamais prête — l’API n’est même pas interrogée', { tel, tablette, petit, demandes });
    const ordi = await D.iaChromePrete({ w: fen() });
    const aTelecharger = await D.iaChromePrete({ w: fen({ dispo: 'downloadable' }) });
    dit(ordi === true && aTelecharger === false, 'D sur ordinateur : prête seulement si le modèle est déjà là (« available »), jamais un téléchargement lancé', { ordi, aTelecharger });
  }

  // ── E. 50 identiques ──
  {
    const els = Array.from({ length: 50 }, (_, i) => ach('i' + i, 'Adidas Spezial bleu 42'));
    const cible = { titre: 'Adidas Spezial bleu', marque: 'Adidas', taille: '42', photo: 'c.jpg', avantMs: T + 6 * J, enLigneMs: T + 6 * J };
    const s = F.sectionsRelier({ elements: els, cible, lecture: lec, maintenant: T + 7 * J });
    const r = await D.departager({ hesite: s.hesite, cible, candidats: s.suggestions.map((x) => ({ cle: x.el.cle, photo: 'meme.jpg' })),
      empreinteDe: async () => ({}), similarite: () => 0.99, iaChrome: { pret: async () => true, comparer: async () => ({ meme: 'A' }) } });
    const s2 = F.sectionsRelier({ elements: els, cible, lecture: lec, maintenant: T + 7 * J, departage: r });
    dit(s.hesite && s.egalite && !s.suggestions.some((x) => x.meilleure), 'E 50 identiques ⇒ « à égalité », aucune mise en avant', { n: s.suggestions.length, h: s.hesite });
    dit(r.etape !== 'image', 'E … des photos identiques ne tranchent pas', r.etape);
    dit(s2.egalite && !s2.suggestions.some((x) => x.meilleure || x.sur), 'E … et même désignée par l’IA de Chrome, aucune n’est présentée comme sûre', s2.suggestions.slice(0, 2).map((x) => [x.el.cle, x.departage]));
  }

  // ── F. La date de retrait, les défauts, le prix ──
  {
    const enLigne = T + 50 * J;
    const cible = { titre: 'Puma Suede Classic noir', marque: 'Puma', taille: '42', photo: '', avantMs: enLigne, enLigneMs: enLigne, prix: 80 };
    // Le même titre, commandés le même jour : l'un retiré la VEILLE de la mise en ligne, l'autre six semaines avant.
    // (la fraîcheur est la même pour les deux, et l'ordre de repli — la clé — mettrait « a-vieux » devant : seul l'écart retrait →
    // mise en ligne peut classer « z-veille » premier)
    const els = [ach('a-vieux', 'Puma Suede Classic 42', { recuMs: T + 8 * J, tFrais: enLigne - J }), ach('z-veille', 'Puma Suede Classic 42', { recuMs: enLigne - J, tFrais: enLigne - J })];
    const s = F.sectionsRelier({ elements: els, cible, lecture: lec, maintenant: enLigne + 30 * J });
    dit(cles(s)[0] === 'z-veille', 'F la DATE DE RETRAIT classe : retiré la veille de la mise en ligne devant retiré six semaines avant', s.suggestions.map((x) => [x.el.cle, x.score]));
    const c2 = { ...cible, titre: 'Puma Suede Classic noir usée' };
    const e2 = [ach('a-propre', 'Puma Suede Classic 42'), ach('z-use', 'Puma Suede Classic 42 usee')];
    const s2 = F.sectionsRelier({ elements: e2, cible: c2, lecture: lec, maintenant: enLigne });
    dit(cles(s2)[0] === 'z-use' && s2.suggestions[0].morceaux.some((m) => m.cle === 'defaut'), 'F un DÉFAUT écrit des deux côtés (« usée ») classe devant', s2.suggestions.map((x) => [x.el.cle, x.score]));
    const e3 = [ach('a-cher', 'Puma Suede Classic 42', { prix: 120 }), ach('z-coherent', 'Puma Suede Classic 42', { prix: 45 })];
    const s3 = F.sectionsRelier({ elements: e3, cible, lecture: lec, maintenant: enLigne });
    dit(cles(s3)[0] === 'z-coherent', 'F un PRIX cohérent (payé sous le prix de vente) classe devant un achat payé bien plus cher', s3.suggestions.map((x) => [x.el.cle, x.score]));
  }

  // ── G. Le pourquoi en une ligne ──
  {
    const enLigne = T + 10 * J;
    const s = F.sectionsRelier({ elements: [ach('x', 'Puma Suede Classic 42', { recuMs: enLigne - J })], cible: { titre: 'Puma Suede Classic noir', marque: 'Puma', taille: '42', avantMs: enLigne, enLigneMs: enLigne }, lecture: lec, maintenant: enLigne });
    const m = (s.suggestions[0] || { morceaux: [] }).morceaux;
    dit(m[0] && m[0].cle === 'chrono' && m[0].vars.source === 'retire' && m.some((x) => x.cle === 'marque') && m.some((x) => x.cle === 'taille'), 'G le pourquoi commence par « retiré le …, mis en ligne le … », puis marque et taille', m.map((x) => x.cle));
    const manque = [];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const t = fs.readFileSync(path.join(SRC, 'i18n', 'langues', l, 'tableau.js'), 'utf8'), rs = fs.readFileSync(path.join(SRC, 'i18n', 'langues', l, 'relierSimple.js'), 'utf8');
      for (const k of ['la.r.chronoRetire', 'la.r.chronoArrive', 'la.r.defaut', 'la.r.photoProche', 'la.r.photoIa', 'la.r.defaut.usure']) if (!t.includes('"' + k + '"')) manque.push(l + ' ' + k);
      for (const k of ['rsf.dep.image', 'rsf.dep.iaChrome']) if (!rs.includes('"' + k + '"')) manque.push(l + ' ' + k);
    }
    const g = src('natif/ecrans/LierAchatGrille.jsx');
    dit(!manque.length && /la\.r\.chronoRetire/.test(g) && /la\.r\.defaut/.test(g), 'G ces raisons sont dites par tr(), en 5 langues', manque);
  }

  // ── H. Le branchement ──
  {
    const f = src('relier/FeuilleRelier.jsx'), c = src('ecrans/Comptabilite.jsx');
    dit(/if \(!cleHesite \|\| typeof departageur !== 'function' \|\| !photoCible\) return undefined;/.test(f) && /data-fr-departage-dit=/.test(f) && /tr\('rsf\.dep\.' \+ departage\)/.test(f),
      'H la feuille ne départage que quand les règles hésitent, et dit « Photo la plus proche »');
    dit((c.match(/departageur=\{departageurRelier\}/g) || []).length === 2, 'H l’app branche les DEUX feuilles (depuis un article, depuis un achat)');
    dit(/pret: \(\) => dep\.iaChromePrete\(\),/.test(c) && !/imageDisponible/.test(c.slice(c.indexOf('const departageurRelier'), c.indexOf('const departageurRelier') + 2500)),
      'H l’app ne demande l’IA de Chrome que par `iaChromePrete` (ordinateur, modèle déjà là)');
    const n = fs.readFileSync(path.join(SRC, 'nouveautes.js'), 'utf8');
    dit(/id: 'relier-photo-departage'/.test(n), 'H une ligne dans « Quoi de neuf »');
  }
  if (bavard) console.log(`\n${ok} ✅  ${ko} ❌`);
  return { ok, ko };
}

(async () => {
  const r = await lancer(path.join(R, 'src'));
  let rouge = r.ko > 0;
  if (process.argv.includes('--mutation')) {
    console.log('\n── Mutations (chacune doit rendre l’audit ROUGE) ──');
    for (const [nom, [f, avant, apres]] of Object.entries(MUTS)) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'relier-ia-'));
      fs.cpSync(path.join(R, 'src'), path.join(dir, 'src'), { recursive: true });
      const p = path.join(dir, f); const t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { console.log('❌ mutation ' + nom + ' : motif introuvable'); rouge = true; continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      const m = await lancer(path.join(dir, 'src'), false);
      console.log((m.ko > 0 ? '✅ ' : '❌ ') + 'mutation ' + nom + (m.ko > 0 ? ' → rouge (' + m.ko + ')' : ' → reste VERT'));
      if (!m.ko) rouge = true;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  process.exitCode = rouge ? 1 : 0;
})();
