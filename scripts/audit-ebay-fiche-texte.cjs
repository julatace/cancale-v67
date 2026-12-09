// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — eBay : TITRE AU MAXIMUM, POINTURES SANS ERREUR, RÉPONSES D'UNE PAIRE (9 déc. 2026, lot ebay-fiche-texte)
//  Lecture seule, aucune donnée réelle (tout est fabriqué ici). Exécute les VRAIS modules :
//  src/ebay/pointures.js, src/ebay/titre.js, src/ebay/pointuresReponses.js, et la fonction `autoRemplirAttributs`
//  extraite de src/ecrans/Ebay.jsx.
//   T  titre : ≤ 80 caractères sur 60 fiches fabriquées (longues, courtes, vides) ; ordre de priorité (UK lâché avant
//      US, US avant la référence, la marque et la taille jamais lâchées) ; coupé sur un mot ; « taille 42 » (pas T42).
//   I  rien d'inventé : chaque mot du titre vient de la fiche (marque, SES mots, couleur, référence, taille, état) ;
//      un champ inconnu est omis ; la marque n'est jamais lue dans le titre ; l'état inconnu n'écrit rien.
//   P  pointures : tables (Nike homme/femme…) ; marque inconnue, genre inconnu, enfant, hors table, deux lignes ⇒
//      AUCUNE conversion ; chaque table est monotone (une pointure plus grande n'est jamais plus petite ailleurs),
//      chaque table cite sa source dans l'en-tête.
//   A  caractéristiques : « US Shoe Size » ne reçoit JAMAIS la pointure EU ; liste fermée ⇒ la valeur exacte et une seule.
//      (Rouge sur le code d'avant : `autoRemplirAttributs` recopiait « 42 » dans « US Shoe Size ».)
//   R  réponses : remplies seulement d'infos sûres ; une info manquante ⇒ modèle vide (jamais « {taille} ») ;
//      dans la langue du message.
//   S  rien sans SON toucher : la feuille n'appelle `envoyer` qu'après `confirmer` ; le corps envoyé n'a ni prix ni
//      `expectedPrice` ; ReponsesQuestion n'appelle aucune route ; aucune nouvelle fonction api/.
//  `--mutation` : chaque règle affaiblie dans une copie des modules ⇒ l'audit doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const MODULES = ['pointures.js', 'titre.js', 'pointuresReponses.js'];

// `autoRemplirAttributs` d'Ebay.jsx, exécutée avec les VRAIS modules de pointure (ou sans, sur le code d'avant).
function extraireAuto(src) {
  const i = src.indexOf('function autoRemplirAttributs(');
  if (i < 0) return null;
  let j = src.indexOf(') {', i) + 2, n = 0, k = j;   // le corps : après la liste des paramètres (déstructurée)
  for (; k < src.length; k++) { if (src[k] === '{') n++; else if (src[k] === '}') { n--; if (!n) break; } }
  const avant = src.slice(0, i);
  const cst = (nom) => { const m = new RegExp('const ' + nom + ' = (\\{[^\\n]*\\});').exec(avant); return m ? m[1] : '{}'; };
  return `const TYPE_EBAY = ${cst('TYPE_EBAY')}; const DEPARTEMENT_EBAY = ${cst('DEPARTEMENT_EBAY')};\n${src.slice(i, k + 1)}\nreturn autoRemplirAttributs;`;
}

async function verifier(dossier, { silencieux = false, ebayJsx = 'src/ecrans/Ebay.jsx' } = {}) {
  const fautes = [];
  const dit = (ok, quoi) => { if (!ok) fautes.push(quoi); else if (!silencieux) console.log('  ✓ ' + quoi); };
  const imp = (f) => import(pathToFileURL(path.join(dossier, f)).href + '?t=' + Date.now() + Math.random());
  let P, T, R;
  try { P = await imp('pointures.js'); T = await imp('titre.js'); R = await imp('pointuresReponses.js'); } catch (e) { return ['modules absents : ' + e.message]; }

  // ── P : pointures ──
  const c = (marque, genre, taille) => P.convertirPointure({ marque, genre, taille });
  const nh = c('Nike', 'homme', '42,5');
  dit(nh.etat === 'ok' && nh.us === '9' && nh.uk === '8' && nh.table === 'nike-homme', 'P1 Nike homme EU 42,5 ⇒ US 9 · UK 8 (table nike-homme)');
  const nf = c('Nike', 'femme', '42,5');
  dit(nf.etat === 'ok' && nf.us === '10,5' && nf.table === 'nike-femme', 'P2 Nike femme EU 42,5 ⇒ US 10,5 : homme et femme distincts');
  dit(c('Air Jordan', 'homme', '44').us === '10' && c('Nike SB', 'homme', '44').us === '10', 'P3 Jordan et Nike SB suivent la table Nike');
  const ad = c('adidas', 'homme', '42 2/3');
  dit(ad.etat === 'ok' && ad.us === '9' && ad.uk === '8,5', 'P4 adidas EU 42 2/3 ⇒ US 9 · UK 8,5 (grille au tiers)');
  for (const [m, g, t, r] of [['Autry', 'homme', '42', 'marque'], ['Yeezy', 'homme', '42', 'marque'], ['', 'homme', '42', 'marque'], ['Nike', '', '42', 'genre'], ['Nike', 'enfant', '35', 'enfant'],
    ['Nike', 'homme', '60', 'taille'], ['Nike', 'homme', '41,5', 'horsTable'], ['Nike', 'homme', 'UK 6', 'ambigu'], ['New Balance', 'femme', '38', 'genre'], ['Nike', 'homme', '42.3', 'taille']]) {
    const x = c(m, g, t);
    dit(x.etat === 'aucune' && x.raison === r && x.us === undefined, `P5 ${m || '(sans marque)'} ${g || '(sans genre)'} ${t} ⇒ aucune conversion (${r})`);
  }
  let monotone = true, entetes = true;
  const src = fs.readFileSync(path.join(dossier, 'pointures.js'), 'utf8');
  for (const [cle, t] of Object.entries(P.TABLES)) {
    for (let i = 1; i < t.lignes.length; i++) for (let col = 0; col < 3; col++) if (t.lignes[i][col] < t.lignes[i - 1][col]) monotone = false;
    const fam = cle.split('-')[0];
    if (!new RegExp('//\\s+' + fam + '\\s+https://').test(src)) entetes = false;
    if (!/^(homme|femme)$/.test(t.genre)) entetes = false;
  }
  dit(monotone, 'P6 chaque table monte dans les trois colonnes (US, UK, EU)');
  dit(entetes && /transcrites le 9 déc\. 2026/.test(src), 'P7 chaque famille de table cite sa source (URL) et sa date ; aucune table enfant');
  dit(!Object.keys(P.TABLES).some((k) => /enfant/.test(k)), 'P8 aucune table enfant (une pointure enfant ne se convertit pas)');

  // ── A : caractéristiques ──
  const attrs = [{ nom: 'US Shoe Size', valeurs: [] }, { nom: 'UK Shoe Size', valeurs: [] }, { nom: 'EU Shoe Size', valeurs: ['42', '42.5', '43'] }, { nom: 'Pointure US', valeurs: ['8', '8.5', 'US 9', '9'] }];
  const asp = P.aspectsPointure(attrs, nh, {});
  dit(asp['US Shoe Size'] === '9' && asp['UK Shoe Size'] === '8' && asp['EU Shoe Size'] === '42.5', 'A1 Nike homme 42,5 : US 9, UK 8, EU « 42.5 » (la valeur de la liste d’eBay)');
  dit(asp['Pointure US'] === undefined, 'A2 deux valeurs de la liste valent 9 (« US 9 », « 9 ») ⇒ rien posé');
  const sans = P.aspectsPointure(attrs, c('Autry', 'homme', '42'), { pointure: P.lirePointure('42') });
  dit(!sans['US Shoe Size'] && !sans['UK Shoe Size'] && sans['EU Shoe Size'] === '42', 'A3 marque sans table : US et UK vides, EU tel quel (jamais 42 dans US)');
  let auto = null, autoAutre = null;
  try {
    const code = extraireAuto(fs.readFileSync(path.join(RACINE, ebayJsx), 'utf8'));
    // `vendCourant` (src/profilVendeur.js) : la règle d'un vendeur de Sneakers, puis celle d'un autre vendeur (A7).
    const fab = (vend) => code && new Function('convertirPointure', 'aspectsPointure', 'systemeAspect', 'lirePointure', 'vendCourant', code)(P.convertirPointure, P.aspectsPointure, P.systemeAspect, P.lirePointure, () => vend);
    auto = fab('sneakers'); autoAutre = fab('autre');
  } catch (e) { auto = null; }
  if (auto) {
    const at = [{ nom: 'US Shoe Size', valeurs: [] }, { nom: 'UK Shoe Size', valeurs: [] }, { nom: 'EU Shoe Size', valeurs: [] }, { nom: 'Marque', valeurs: [] }];
    const o1 = auto(at, { titre: 'Autry Medalist 42', marque: 'Autry', taille: '42', faits: { marque: 'Autry', taille: '42', genre: 'homme' } });
    dit(!o1['US Shoe Size'] && !o1['UK Shoe Size'], 'A4 publication : « US/UK Shoe Size » jamais remplis avec la pointure EU (Autry 42)');
    const o2 = auto(at, { titre: 'Nike Dunk 42,5', marque: 'Nike', taille: '42,5', faits: { marque: 'Nike', taille: '42,5', genre: 'homme' } });
    dit(o2['US Shoe Size'] === '9' && o2['UK Shoe Size'] === '8' && o2['EU Shoe Size'] === '42,5', 'A5 publication : Nike homme 42,5 ⇒ US 9 · UK 8 · EU 42,5');
    const o3 = auto(at, { titre: 'Nike Dunk 42,5', marque: 'Nike', taille: '42,5', faits: { marque: 'Nike', taille: '', genre: 'homme' } });
    dit(!o3['US Shoe Size'], 'A6 publication : une pointure lue dans le TITRE ne se convertit pas (seulement la pointure enregistrée)');
    const o4 = autoAutre(at, { titre: 'Nike Dunk 42,5', marque: 'Nike', taille: '42,5', faits: { marque: 'Nike', taille: '42,5', genre: 'homme' } });
    dit(!o4['US Shoe Size'] && !o4['UK Shoe Size'] && o4['EU Shoe Size'] === '42,5', 'A7 publication hors Sneakers : aucune conversion (US/UK vides, EU telle quelle)');
  } else dit(false, 'A4 `autoRemplirAttributs` lisible dans Ebay.jsx');

  // ── T et I : titre ──
  const marques = ['Nike', 'adidas', 'New Balance', 'Salomon', 'Autry', 'ASICS', ''];
  const titres = ['Nike Air Max 90 blanche taille 42,5 très bon état', 'Dunk Low Retro Panda Black White édition spéciale collector limitée super rare introuvable 2021 neuve', 'Samba OG T42',
    '', 'XT-6 Advanced Vanilla Ice 44 2/3 état correct', 'Medalist low', 'Gel-Kayano 14 Cream Pure Silver 1201A019-108 pointure 43,5 neuf avec étiquette'];
  const couleurs = ['Blanc', 'Noir', '', 'Gris'], etats = ['Très bon état', 'Neuf avec étiquette', '', 'Satisfaisant', 'Bon état'], genres = ['homme', 'femme', '', 'enfant'], tailles = ['42,5', '44 2/3', '43,5', '', '38', 'M'];
  let tousCourts = true, aucunMot = true, ordre = true, motsCoupes = true, tailleMot = true;
  for (let i = 0; i < 60; i++) {
    const f = { marque: marques[i % 7], titre: titres[(i * 3) % 7], couleur: couleurs[i % 4], etat: etats[i % 5], genre: genres[i % 4], taille: tailles[i % 6], ref: i % 3 ? '' : 'DD1391-100' };
    const r = T.composerTitreEbay(f);
    if (r.titre.length > 80 || r.longueur !== r.titre.length) tousCourts = false;
    const permis = new Set([f.marque, f.titre, f.couleur, f.ref, f.taille, T.motEtat(f.etat), 'taille', 'EU', 'US', 'UK', '1/3', '2/3'].join(' ').toLowerCase().replace(/,/g, ' ').split(/\s+/).filter(Boolean));
    for (const m of r.titre.toLowerCase().replace(/,/g, ' ').split(/\s+/).filter(Boolean)) if (!permis.has(m) && !/^\d+(\.\d)?$/.test(m) && !/^\d+$/.test(m)) { aucunMot = false; if (!silencieux) console.log('    mot inventé ?', m, '←', r.titre); }
    if (r.parts.find((p) => p.cle === 'marque' && !p.gardee) || r.parts.find((p) => p.cle === 'taille' && !p.gardee)) ordre = false;
    if (r.omis.includes('ref') && !r.omis.includes('us') && r.parts.some((p) => p.cle === 'us')) ordre = false;
    if (r.omis.includes('us') && !r.omis.includes('uk') && r.parts.some((p) => p.cle === 'uk')) ordre = false;
    const mm = T.modeleDeTitre(f.titre, { marque: f.marque, ref: f.ref, couleur: f.couleur });
    const motsM = new Set(mm.split(' '));
    const pm = r.parts.find((p) => p.cle === 'modele'); if (pm && pm.gardee && pm.texte.split(' ').some((w) => !motsM.has(w))) motsCoupes = false;
    if (/\bT\d/.test(r.titre)) tailleMot = false;
  }
  dit(tousCourts, 'T1 60 fiches : chaque titre ≤ 80 caractères');
  dit(ordre, 'T2 ordre de priorité : la marque et la taille jamais lâchées ; UK lâché avant US, US avant la référence');
  dit(motsCoupes, 'T3 le modèle se raccourcit MOT par MOT (aucun mot coupé)');
  dit(tailleMot, 'T4 « taille 42 », jamais « T42 »');
  dit(aucunMot, 'I1 aucun mot inventé : chaque mot du titre vient de la fiche');
  const r1 = T.composerTitreEbay({ marque: 'Nike', titre: 'Nike Air Max 90 blanche taille 42,5 très bon état', couleur: 'Blanc', etat: 'Très bon état', genre: 'homme', taille: '42,5', ref: 'DD1391-100' });
  dit(r1.titre === 'Nike Air Max 90 blanche DD1391-100 taille EU 42,5 US 9 UK 8 Très bon état', 'T5 exemple complet : « ' + r1.titre + ' »');
  const r2 = T.composerTitreEbay({ marque: '', titre: 'Nike Air Max 90 42', etat: '', genre: 'homme', taille: '42' });
  dit(!/US|UK/.test(r2.titre) && r2.absents.includes('marque') && r2.absents.includes('etat'), 'I2 marque pas enregistrée : pas de conversion (jamais lue dans le titre), omise et dite');
  const r3 = T.composerTitreEbay({ marque: 'Nike', titre: 'Air Force 1', etat: 'Comme neuf ?!', genre: 'homme', taille: '' });
  dit(r3.titre === 'Nike Air Force 1' && r3.absents.includes('taille') && r3.absents.includes('etat'), 'I3 taille et état inconnus : omis (« ' + r3.titre + ' »)');
  const r4 = T.composerTitreEbay({ marque: 'Nike', titre: 'Dunk', genre: '', taille: '42' });
  dit(r4.titre === 'Nike Dunk taille 42', 'I4 genre pas su : la taille seule, sans US/UK');
  const r5 = T.composerTitreEbay({ marque: 'Nike', titre: 'Dunk Low Retro Panda Black White', couleur: 'Noir', etat: 'Neuf avec étiquette', genre: 'homme', taille: '42,5', ref: 'DD1391-100' });
  dit(r5.longueur <= 80 && r5.omis[0] === 'uk' && /US 9/.test(r5.titre) && !/UK 8/.test(r5.titre), 'T7 trop long : UK lâché le premier, US gardé (« ' + r5.titre + ' »)');
  const pr = T.propositionTitre('Nike Dunk taille 42', { marque: 'Nike', titre: 'Dunk', taille: '42' });
  dit(pr.etat === 'pareil', 'T6 un titre déjà au maximum n’est pas reproposé');

  // ── R : réponses ──
  const fiche = { marque: 'Nike', titre: 'Dunk Low', taille: '42,5', genre: 'homme', etat: 'Très bon état' };
  const fa = R.faitsReponse(fiche, { semelle: 27.5, defauts: 'petite trace semelle gauche' }, 'https://www.ebay.fr/itm/123456789012', 'fr');
  const ms = R.modelesPaire(fa, 'fr');
  const mt = ms.find((m) => m.id === 'taille');
  dit(mt.texte.includes('EU 42,5') && mt.texte.includes('US 9') && mt.texte.includes('UK 8') && mt.texte.includes('Nike homme'), 'R1 réponse taille : EU 42,5, US 9, UK 8, la table nommée');
  dit(ms.find((m) => m.id === 'mesures').texte.includes('27,5 cm') && ms.find((m) => m.id === 'etat').texte.includes('petite trace'), 'R2 semelle et défauts : SES mots, tels quels');
  const vide = R.modelesPaire(R.faitsReponse({ marque: 'Autry', titre: 'x', taille: '', etat: '' }, null, 'https://evil.example/itm/1', 'fr'), 'fr');
  dit(vide.every((m) => !m.texte) && vide.every((m) => !/\{/.test(m.texte)), 'R3 rien de sûr ⇒ aucun modèle rempli, jamais une variable brute ; un lien hors eBay refusé');
  const sansConv = R.modelesPaire(R.faitsReponse({ marque: 'Autry', taille: '42', genre: 'homme', etat: 'Bon état' }, null, '', 'fr'), 'fr').find((m) => m.id === 'taille');
  dit(sansConv.texte.includes('EU 42') && !/US|UK/.test(sansConv.texte), 'R4 marque sans table : la taille seule, aucune conversion dite');
  const en = R.modelesPaire(R.faitsReponse(fiche, null, '', 'en'), 'en').find((m) => m.id === 'taille');
  dit(/Size: EU 42\.5/.test(en.texte) && /men/.test(en.texte), 'R5 dans la langue du message (anglais : « Size: EU 42.5 », « men »)');
  return fautes;
}

function verifierFichiers() {
  const fautes = [];
  const dit = (ok, quoi) => { if (!ok) fautes.push(quoi); else console.log('  ✓ ' + quoi); };
  const fe = sansCommentaires(lire('src/ebay/titreFeuille.jsx'));
  const corpsEnvoi = /const envoyerChoix = async[\s\S]*?\n {2}\};/.exec(fe);
  dit(!!corpsEnvoi && /const ok = await confirmer\([\s\S]*?\);\s*if \(!ok\) return/.test(corpsEnvoi[0]) && corpsEnvoi[0].indexOf('await confirmer(') < corpsEnvoi[0].indexOf('envoyerUne(l)'), 'S1 la feuille n’envoie qu’après SA confirmation');
  dit((fe.match(/envoyerChoix\(/g) || []).length === 2 && !/useEffect\([^)]*envoyer/.test(fe), 'S2 « Envoyer » et « Envoyer N titres » sont les seuls appels ; aucun effet n’envoie');
  const eb = sansCommentaires(lire('src/ecrans/Ebay.jsx'));
  const env = /envoyer=\{async \(it, titre\) => \{[\s\S]*?\}\}\/>/.exec(eb);
  dit(!!env && /action: 'modifierannonce'/.test(env[0]) && !/price|Price|prix/.test(env[0].replace(/\/\/[^\n]*/g, '')) && /expectedTitle/.test(env[0]), 'S3 le corps envoyé : le titre et le titre vu, ni prix ni expectedPrice');
  const rq = sansCommentaires(lire('src/ebay/ReponsesQuestion.jsx'));
  dit(!/fetch\(|appelEbay|appelerEbay|appelCrm|'repondre'/.test(rq) && /onChoisir\(m\.texte\)/.test(rq), 'S4 ReponsesQuestion remplit le champ, n’appelle aucune route');
  const gs = lire('src/ebayGestion.jsx');
  dit(/<ReponsesQuestion paire=\{paireSel\}/.test(gs), 'S5 les réponses sont montées dans la question eBay, avec la paire reliée par identité');
  const api = fs.readdirSync(path.join(RACINE, 'api')).filter((f) => f.endsWith('.js'));
  dit(api.length <= 12, `S6 api/ : ${api.length} fonctions (12 au plus)`);
  const src = ['src/ebay/titre.js', 'src/ebay/pointures.js', 'src/ebay/pointuresReponses.js', 'src/ebay/titreFeuille.jsx', 'src/ebay/titreSources.js', 'src/ebay/ReponsesQuestion.jsx'].map(lire).join('\n');
  dit(!/api\/ai|anthropic|openai|clé ia|cleIA/i.test(sansCommentaires(src)), 'S7 aucune IA, aucune clé (§2.9) : des règles seulement');
  const cles = new Set([...src.matchAll(/tr\(['`](ebft\.[a-zA-Z.]+)/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')));
  const fr = lire('src/i18n/langues/fr/ebayFicheTexte.js');
  let manque = [...cles].filter((k) => !fr.includes(`"${k}"`));
  for (const l of ['en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/ebayFicheTexte.js`); manque = manque.concat([...fr.matchAll(/"(ebft\.[^"]+)"/g)].map((m) => m[1]).filter((k) => !t.includes(`"${k}"`)).map((k) => l + ':' + k)); }
  dit(!manque.length, 'S8 chaque texte par tr(), en fr puis en/es/it/de' + (manque.length ? ' — manque ' + manque.join(', ') : ''));
  dit(/id: 'ebay-fiche-texte'/.test(lire('src/nouveautes.js')), 'S9 une ligne dans Quoi de neuf');
  const so = sansCommentaires(lire('src/ebay/titreSources.js'));
  dit(/const sn = vendCourant\(\) === 'sneakers';/.test(so) && /pointure: sn \? /.test(so) && /genre: sn \? /.test(so), 'S10 hors Sneakers : ni genre ni pointure pour le titre et les réponses (aucune conversion montrée)');
  const rq2 = sansCommentaires(lire('src/ebay/ReponsesQuestion.jsx'));
  dit(/m\.id !== 'mesures' \|\| vendCourant\(\) === 'sneakers'/.test(rq2), 'S11 hors Sneakers : pas de bouton « Semelle »');
  return fautes;
}

(async () => {
  const mutation = process.argv.includes('--mutation');
  console.log('audit-ebay-fiche-texte');
  const dos = path.join(RACINE, 'src/ebay');
  let fautes;
  try { fautes = (await verifier(dos)).concat(fs.existsSync(path.join(dos, 'titreFeuille.jsx')) ? verifierFichiers() : ['src/ebay/titreFeuille.jsx absent']); } catch (e) { fautes = ['plantage ' + e.message]; }
  for (const f of fautes) console.log('  ✗ ' + f);
  if (!mutation) { console.log(fautes.length ? `ROUGE : ${fautes.length} faute(s)` : 'VERT'); process.exit(fautes.length ? 1 : 0); }
  if (fautes.length) { console.log('ROUGE avant les mutations'); process.exit(1); }
  const MUT = [
    ['titre.js', "{ max = TITRE_EBAY_MAX, langue = 'fr' } = {}", "{ max = 120, langue = 'fr' } = {}", 'titre au-delà de 80'],
    ['titre.js', "if (['marque', 'modele', 'taille'].includes(k)) continue;", "if (['marque', 'modele'].includes(k)) continue;", 'taille lâchée'],
    ['titre.js', "export const PRIORITE = Object.freeze(['marque', 'modele', 'taille', 'ref', 'us', 'etat', 'couleur', 'uk']);", "export const PRIORITE = Object.freeze(['marque', 'modele', 'taille', 'ref', 'uk', 'etat', 'couleur', 'us']);", 'US lâché avant UK'],
    ['titre.js', "const marque = propre(fiche.marque);", "const marque = propre(fiche.marque) || (propre(fiche.titre).split(' ')[0] || '');", 'marque lue dans le titre'],
    ['titre.js', "return k ? (ETATS[k][langue] || ETATS[k].fr) : '';", "return k ? (ETATS[k][langue] || ETATS[k].fr) : 'Occasion';", 'état inconnu deviné'],
    ['titre.js', "taille = pz.sys === 'EU' ? `${MOT_TAILLE[L]} ${fmt(pz.val)}`", "taille = pz.sys === 'EU' ? `T${fmt(pz.val)}`", '« T42 » au lieu de « taille 42 »'],
    ['pointures.js', "  if (!f) return { etat: 'aucune', raison: 'marque' };", "  const f0 = f || 'nike';", 'marque inconnue convertie en Nike'],
    ['pointures.js', "if (g !== 'homme' && g !== 'femme') return { etat: 'aucune', raison: 'genre' };", "if (g !== 'homme' && g !== 'femme') return convertirPointure({ marque, genre: 'homme', taille: p });", 'genre inconnu ⇒ homme'],
    ['pointures.js', "if (g === 'enfant') return { etat: 'aucune', raison: 'enfant' };", '', 'enfant converti'],
    ['pointures.js', "if (hits.length > 1) return { etat: 'aucune', raison: 'ambigu', table: cle };", '', 'deux lignes : la première prise'],
    ['pointures.js', "if (!hits.length) return { etat: 'aucune', raison: 'horsTable', table: cle };", "if (!hits.length) { const pr = [...t.lignes].sort((a, b) => Math.abs(a[c] - p.val) - Math.abs(b[c] - p.val)); hits.push(pr[0]); }", 'ligne voisine prise'],
    ['pointures.js', "[8.5, 7.5, 42], [9, 8, 42.5]", "[8.5, 7.5, 42], [9.5, 8, 42.5]", 'table Nike faussée'],
    ['pointures.js', "if (val == null && sysA === 'EU' && pointure && pointure.sys === 'EU') val = pointure.val;", "if (val == null && pointure) val = pointure.val;", 'EU recopiée dans US'],
    ['pointures.js', "return ok.length === 1 ? ok[0] : null;", "return ok.length ? ok[0] : null;", 'liste ambiguë tranchée'],
    ['pointuresReponses.js', "taille: F.taille ? [phTaille()", "taille: true ? [phTaille()", 'réponse taille sans taille'],
    ['pointuresReponses.js', "if (LIEN_EBAY.test(String(lien || ''))) out.lien = String(lien);", "if (lien) out.lien = String(lien);", 'lien hors eBay accepté'],
  ];
  let rate = 0;
  for (const [f, de, vers, nom] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebft-mut-'));
    for (const x of MODULES) fs.copyFileSync(path.join(dos, x), path.join(tmp, x));
    const s = fs.readFileSync(path.join(tmp, f), 'utf8');
    if (!s.includes(de)) { console.log('  ? mutation introuvable : ' + nom); rate++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(tmp, f), s.replace(de, vers));
    let r; try { r = await verifier(tmp, { silencieux: true }); } catch (e) { r = ['plantage ' + e.message]; }
    console.log((r.length ? '  ✓ ROUGE' : '  ✗ VERT ') + ' sous la mutation : ' + nom);
    if (!r.length) rate++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  // Mutations des écrans : le corps qui envoie un prix, la feuille qui envoie sans confirmer, la publication d'avant.
  const MUTF = [
    ['src/ecrans/Ebay.jsx', (s) => s.replace("title: titre, expectedTitle: it.title || '',", "title: titre, expectedTitle: it.title || '', price: it.price, expectedPrice: it.price,"), 'le prix envoyé avec le titre'],
    ['src/ebay/ReponsesQuestion.jsx', (s) => s.replace("m.id !== 'mesures' || vendCourant() === 'sneakers'", 'true'), '« Semelle » hors Sneakers'],
    ['src/ebay/titreSources.js', (s) => s.replace("const sn = vendCourant() === 'sneakers';", 'const sn = true;'), 'genre et pointure donnés hors Sneakers (titre, réponses)'],
    ['src/ebay/titreFeuille.jsx', (s) => s.replace("const ok = await confirmer(", "const ok = true || await confirmer("), 'envoi sans confirmation'],
    ['src/ebay/ReponsesQuestion.jsx', (s) => s.replace("onClick={() => m.texte && onChoisir(m.texte)}", "onClick={() => m.texte && onChoisir(m.texte)} onMouseEnter={() => fetch('/api/ebay', { method: 'POST', body: JSON.stringify({ action: 'repondre', body: m.texte }) })}"), 'réponse envoyée seule'],
  ];
  for (const [f, mut, nom] of MUTF) {
    const p = path.join(RACINE, f), avant = fs.readFileSync(p, 'utf8'), apres = mut(avant);
    if (apres === avant) { console.log('  ? mutation introuvable : ' + nom); rate++; continue; }
    fs.writeFileSync(p, apres);
    let r; try { r = verifierFichiers(); } finally { fs.writeFileSync(p, avant); }
    console.log((r.length ? '  ✓ ROUGE' : '  ✗ VERT ') + ' sous la mutation : ' + nom);
    if (!r.length) rate++;
  }
  // Le code d'avant de la publication (US Shoe Size ⇐ la pointure EU) doit rougir A4 ; la conversion pour tout vendeur, A7.
  for (const [de, vers, nom] of [
    ["    if (systemeAspect(a.nom)) { if (pointuresSys[a.nom]) out[a.nom] = pointuresSys[a.nom]; continue; }\n", '', 'publication d’avant (EU recopiée dans US)'],
    ["const conv = vendCourant() === 'sneakers' ? convertirPointure(", "const conv = true ? convertirPointure(", 'conversion pour tout vendeur (pas seulement Sneakers)'],
  ]) {
    const p = path.join(RACINE, 'src/ecrans/Ebay.jsx'), avant = fs.readFileSync(p, 'utf8');
    const apres = avant.replace(de, vers);
    if (apres === avant) { console.log('  ? mutation introuvable : ' + nom); rate++; continue; }
    fs.writeFileSync(p, apres);
    let r; try { r = await verifier(dos, { silencieux: true }); } finally { fs.writeFileSync(p, avant); }
    console.log((r.length ? '  ✓ ROUGE' : '  ✗ VERT ') + ' sous la mutation : ' + nom);
    if (!r.length) rate++;
  }
  console.log(rate ? `ROUGE : ${rate} mutation(s) sans effet` : 'VERT : chaque mutation rougit l’audit');
  process.exit(rate ? 1 : 0);
})();
