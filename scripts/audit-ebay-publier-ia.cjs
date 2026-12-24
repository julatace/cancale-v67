// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — L'IA AIDE À PUBLIER SUR eBAY, RÉSERVÉE À TOUT VRM 19,99 (23 déc. 2026, lot ebay-publier-ia — décision de Julien)
//  EXÉCUTE les vrais modules src/ebay/publierIa/*.js (bundlés par esbuild) avec une IA SIMULÉE (réponse fixe) et
//  l'API d'eBay simulée : aucun appel réel, aucune écriture.
//   P1 la porte : 19,99 ⇒ ouverte ; 9,99 avec des annonces offertes restantes ⇒ ouverte (offertes) ; épuisées, essai,
//      Gratuit ⇒ hors offre ; plan pas lu ⇒ rien ; la règle serveur (`iaPermise`, `droitsIa`) dit la même chose ;
//   P2 ce qui n'est PAS dans la réponse de l'IA reste VIDE et « À vérifier » ; une catégorie, un état, une valeur de liste
//      fermée hors des listes d'eBay ⇒ refusés ; titre ≤ 80 ; ni lien, ni e-mail, ni téléphone, ni balise ;
//   P3 une SEULE session (une génération) pour toute l'annonce : 1 demande si la catégorie est connue, 3 sinon ; un échec
//      ⇒ rien de posé (ou le partiel validé), raison dite ;
//   P4 un champ qu'il a TOUCHÉ (même vidé) n'est jamais réécrit ; ni un champ qu'il a rempli ; une proposition de l'IA encore
//      intacte peut être remplacée ;
//   P5 l'état : nom officiel d'eBay, définition de la famille, sinon aucune ;
//   P6 la description : SON modèle mot pour mot, HTML mobile sans code refusé (même avec un texte piégé) ;
//   P7 les mesures : bornes, 0 ⇒ « À vérifier », aucune pour une chaussure ;
//   P8 les photos (calcul local) : petite, pas carrée, floue, fond chargé ;
//   P9 « Ce que tu recevras » : frais lus ou grille officielle, sinon « — » (jamais 0 €) ;
//   P10 « semblable » : ni photos, ni N°, ni article relié ; taille et prix « À vérifier » ;
//   P11 groupé : crédit épuisé ⇒ arrêt, le reste « pas fait » ; un échec n'arrête pas ; doublons et déjà en ligne sautés ;
//   P12 la commande vocale : lue strictement ; un morceau manquant ⇒ rien ;
//   P13 l'écran (source) : le bloc est monté dans la publication eBay, éteint hors offre (`BoutonIaHorsOffre`), la fusion
//      reçoit SES touches, aucune version « règles ».
//  `--prouve` : chaque mutation DOIT rougir l'audit.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');
const P = 'src/ebay/publierIa/';

const MUTATIONS = {
  'touche-reecrit': [P + 'passe.js', '    if (T.has(k)) { ignore.push(k); continue; }\n', ''],
  'rempli-reecrit': [P + 'passe.js', '    if (!vide && !intacte) { ignore.push(k); continue; }\n', ''],
  'categorie-libre': [P + 'passe.js', "if (id && (c.suggestions || []).some((s) => s && String(s.id) === id)) prop.categorie = id;", 'if (id) prop.categorie = id;'],
  'liste-fermee-libre': [P + 'passe.js', "if (x.mode === 'SELECTION_ONLY') { const t = vals.find((y) => norme(y) === norme(v)); ok = t || ''; }", "if (x.mode === 'SELECTION_ONLY') { ok = v; }"],
  'titre-long': [P + 'passe.js', 'if (s.length > TITRE_EBAY_MAX) {', 'if (false) {'],
  'manquant-pas-a-verifier': [P + 'passe.js', "else if (x.requis || x.recommande) aVerifier.push('asp:' + x.nom);", ''],
  'deux-sessions': [P + 'moteur.js', "    const sortie = await session.prompt(", "    session = await api.create({});\n    const sortie = await session.prompt("],
  'etat-hors-liste': [P + 'etatsEbay.js', "  return parNom.length === 1 ? String(parNom[0].id) : '';", "  return v;"],
  'definition-autre-famille': [P + 'etatsEbay.js', "  const d = DEFINITIONS[f][norme(label)];", "  const d = DEFINITIONS[f][norme(label)] || DEFINITIONS.vetements[norme(label)] || DEFINITIONS.chaussures[norme(label)] || 'Bon état.';"],
  'lien-garde': [P + 'description.js', ".replace(RE_EMAIL, '').replace(RE_LIEN, '').replace(RE_TEL, '')", ''],
  'html-non-echappe': [P + 'description.js', "para.map(esc).join('<br>')", "para.join('<br>')"],
  'mesure-sans-borne': [P + 'mesures.js', '  return n >= champ.min && n <= champ.max ? n : null;', '  return n > 0 ? n : null;'],
  'porte-999-ouverte': [P + 'porte.js', "  return 'hors-offre';\n}", "  return 'ouverte';\n}"],
  'porte-pas-su-ouverte': [P + 'porte.js', "  if (!planLu) return 'pas-su';", "  if (!planLu) return 'ouverte';"],
  'photo-taille': [P + 'photos.js', '  if (Math.max(w, h) < COTE_MIN_EBAY) points.push', '  if (false) points.push'],
  'recevras-zero': [P + 'recevras.js', "return { etat: 'pasLu', prixC, raison: (modele && modele.raison) || 'pasLu' };", "return { etat: 'ok', prixC, netC: prixC, fraisC: 0 };"],
  'semblable-photos': [P + 'semblable.js', "  out.photos = [];\n", "  out.photos = d.photos || [];\n"],
  'semblable-numero': [P + 'semblable.js', "'id', 'photos', 'numero', ", "'id', 'photos', "],
  'groupe-continue': [P + 'groupe.js', "    if (l.etat === 'echec' && l.raison === 'epuise') stop = true;\n", ''],
  'prix-sous-plancher': [P + 'prix.js', '  if (pl != null && prixC < pl) return', '  if (false) return'],
  'vocal-sans-prix': [P + 'vocal.js', "  if (prixC == null) manque.push('prix');\n", ''],
};

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aepi-')); const entree = path.join(dir, 'e.js');
  const mod = (n, p) => `export * as ${n} from ${JSON.stringify(path.join(R, p))};`;
  fs.writeFileSync(entree, [mod('PO', P + 'porte.js'), mod('PA', P + 'passe.js'), mod('MO', P + 'moteur.js'), mod('ET', P + 'etatsEbay.js'),
    mod('DE', P + 'description.js'), mod('ME', P + 'mesures.js'), mod('PH', P + 'photos.js'), mod('RE', P + 'recevras.js'), mod('SE', P + 'semblable.js'),
    mod('GR', P + 'groupe.js'), mod('PX', P + 'prix.js'), mod('VO', P + 'vocal.js'), mod('PF', 'src/ebay/prixMemeNet.js'), mod('PRG', 'api/_lib/plan-regle.js')].join('\n'));
  const out = path.join(dir, 'b.cjs'); const m = mutation ? MUTATIONS[mutation] : null;
  if (m && !fs.readFileSync(path.join(R, m[0]), 'utf8').includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
  // Sur l'arbre d'AVANT (modules absents) : un rouge dit, jamais une pile d'erreur muette.
  const manquants = ['porte.js', 'passe.js', 'moteur.js', 'prix.js'].filter((f) => !fs.existsSync(path.join(R, P + f)));
  if (manquants.length) { fs.rmSync(dir, { recursive: true, force: true }); console.log('❌ P0 les règles de l’IA eBay n’existent pas : ' + manquants.join(', ')); console.log('❌ 1 rouge(s)'); process.exit(1); }
  await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent',
    plugins: [{ name: 'm', setup(b) {
      if (m) b.onLoad({ filter: /\.js$/ }, (a) => (a.path === path.join(R, m[0]) ? { contents: fs.readFileSync(a.path, 'utf8').replace(m[1], m[2]), loader: 'js' } : undefined));
    } }] });
  const X = require(out); fs.rmSync(dir, { recursive: true, force: true }); return X;
}

// L'IA SIMULÉE : une réponse fixe par demande, comptées ; `echoue` : numéro de la demande qui rejette.
function iaFixe(reponses, { echoue = 0 } = {}) {
  const c = { create: 0, prompt: 0, schemas: [] };
  return { c, api: { availability: async () => 'available', async create() { c.create++; return { async prompt(_e, o) { c.prompt++; c.schemas.push(o && o.responseConstraint); if (echoue && c.prompt === echoue) throw new Error('panne'); const r = reponses[Math.min(c.prompt - 1, reponses.length - 1)]; return '```json\n' + JSON.stringify(r) + '\n```'; }, destroy() {} }; } } };
}

const ATTRIBUTS = [
  { nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: ['Nike', 'Adidas'], longueurMax: 65 },
  { nom: 'Pointure EU', requis: true, mode: 'SELECTION_ONLY', valeurs: ['42', '42,5', '43'] },
  { nom: 'Couleur', requis: false, recommande: true, mode: 'SELECTION_ONLY', valeurs: ['Blanc', 'Noir'] },
  { nom: 'Matière', requis: false, recommande: true, mode: 'FREE_TEXT', valeurs: [] },
  { nom: 'Style', requis: false, recommande: true, mode: 'FREE_TEXT', valeurs: [] },
];
const CONDITIONS = [{ id: '1000', label: 'Neuf avec emballage' }, { id: '1500', label: 'Neuf sans emballage' }, { id: '3000', label: 'Occasion : Très bon état' }, { id: '4000', label: 'Occasion : Bon état' }];
const SUGG = [{ id: '15709', chemin: 'Mode:Homme:Chaussures:Baskets' }, { id: '95672', chemin: 'Mode:Femme:Chaussures:Baskets' }];

async function passe(mutation) {
  const X = await charger(mutation);
  const { PO, PA, MO, ET, DE, ME, PH, RE, SE, GR, VO, PF, PRG, PX } = X;
  let rouges = 0; const dit = (ok, msg, d) => { if (!ok) rouges++; if (!mutation) console.log(`${ok ? '  ✅' : '  ❌'} ${msg}${ok || d === undefined ? '' : '\n       ' + JSON.stringify(d).slice(0, 500)}`); };

  // P1 — la porte
  const off = (u, t) => ({ ok: true, actif: true, branche: true, offertes: true, annonces: { utilise: u, total: t } });
  dit(PO.porteAidesEbay({ planLu: true, iaOuverte: true }) === 'ouverte', 'P1 19,99 (porte unique ouverte) ⇒ aides ouvertes');
  dit(PO.porteAidesEbay({ planLu: true, iaOuverte: false, etatEnLigne: off(3, 10) }) === 'offertes' && PO.aidesActives('offertes'), 'P1 9,99 avec des annonces IA offertes restantes ⇒ aides ouvertes (offertes)');
  dit(PO.porteAidesEbay({ planLu: true, iaOuverte: false, etatEnLigne: off(10, 10) }) === 'hors-offre', 'P1 9,99, les 10 offertes utilisées ⇒ hors offre (visibles, éteintes)');
  dit(PO.porteAidesEbay({ planLu: true, iaOuverte: false, etatEnLigne: { ok: true, actif: false, branche: true } }) === 'hors-offre' && PO.porteAidesEbay({ planLu: true, iaOuverte: false, etatEnLigne: null }) === 'hors-offre',
    'P1 essai, Gratuit, IA en ligne fermée ⇒ hors offre');
  dit(PO.porteAidesEbay({ planLu: false, iaOuverte: false, etatEnLigne: off(0, 10) }) === 'pas-su' && PO.porteAidesEbay({ planLu: true, iaOuverte: false }) === 'pas-su' && !PO.aidesActives('pas-su'),
    'P1 plan ou compteur pas lu ⇒ rien d’ouvert, rien de dit');
  const dP = PRG.droitsIa({ abonnement: { plan: 'pro', statut: 'active', fin_periode: new Date(Date.now() + 864e5).toISOString() } });
  const dE = PRG.droitsIa({ abonnement: { plan: 'extension', statut: 'active', fin_periode: new Date(Date.now() + 864e5).toISOString() } });
  dit(PRG.iaPermise('pro') === true && PRG.iaPermise('extension') === false && PRG.iaPermise('gratuit') !== true && dP.annonces > 0 && (dE.annonces === 0 || dE.offertes === true),
    'P1 la règle SERVEUR (plan-regle.js) : IA à 19,99, pas à 9,99 hors annonces offertes', { pro: dP.annonces, ext: dE });

  // P2/P3 — une réponse PARTIELLE : ni état, ni Couleur, ni Style ; une catégorie inventée ; une pointure hors liste
  const rep1 = { titre: 'Nike Air Max 90 baskets homme blanches cuir pointure 42 très bon état occasion authentique vintage rare', description: 'Baskets Nike Air Max 90 blanches. Contactez-moi sur moi@exemple.fr ou https://site.com, 06 12 34 56 78. <script>alert(1)</script>Belle paire.', requeteCategorie: 'baskets homme', defautsVus: [] };
  const rep2 = { categorie: '99999' };
  const { api: a1, c: c1 } = iaFixe([rep1, rep2]);
  const r1 = await MO.remplirAnnonceIa({ api: a1, images: ['x'], faits: {}, catalogue: {}, chercherCategories: async () => SUGG, lireCategorie: async () => ({ conditions: CONDITIONS, attributs: ATTRIBUTS }) });
  dit(r1.ok && !('categorie' in r1.prop) && r1.aVerifier.includes('categorie'), 'P2 une catégorie hors des propositions d’eBay ⇒ refusée, « À vérifier »', r1);
  dit(r1.prop.titre && r1.prop.titre.length <= 80, 'P2 titre ≤ 80 caractères, coupé à un mot', r1.prop.titre);
  dit(r1.prop.description && !/@|https?:|\b06\b|<script|alert/.test(r1.prop.description), 'P2 description : ni e-mail, ni lien, ni téléphone, ni balise', r1.prop.description);
  dit(c1.create === 1 && c1.prompt === 2, 'P3 UNE session (une génération) ; la catégorie inconnue ⇒ demande « catégorie » parmi celles d’eBay', c1);
  const rep3 = { categorie: '15709' };
  const rep4 = { etat: 'Occasion : Excellent', aspects: { Marque: 'Nike', 'Pointure EU': '44' }, mesures: {} };
  const { api: a2, c: c2 } = iaFixe([rep1, rep3, rep4]);
  const r2 = await MO.remplirAnnonceIa({ api: a2, images: ['x'], catalogue: {}, chercherCategories: async () => SUGG, lireCategorie: async () => ({ conditions: CONDITIONS, attributs: ATTRIBUTS }) });
  dit(r2.ok && r2.prop.categorie === '15709' && c2.create === 1 && c2.prompt === 3, 'P3 3 demandes dans la même génération : texte, catégorie, détails', { c2, p: r2.prop });
  dit(!('etat' in r2.prop) && r2.aVerifier.includes('etat'), 'P2 un état qui n’est pas un nom officiel de la catégorie ⇒ vide, « À vérifier »', r2.prop);
  dit(r2.prop['asp:Marque'] === 'Nike' && !('asp:Pointure EU' in r2.prop) && r2.aVerifier.includes('asp:Pointure EU'), 'P2 liste FERMÉE : « 44 » hors liste ⇒ vide, « À vérifier »', r2.prop);
  dit(!('asp:Couleur' in r2.prop) && r2.aVerifier.includes('asp:Couleur') && r2.aVerifier.includes('asp:Style') && !('asp:Matière' in r2.prop),
    'P2 ce qui n’est PAS dans la réponse reste vide et « À vérifier » (jamais inventé)', r2.aVerifier);
  // catégorie connue ⇒ une seule demande
  const { api: a3, c: c3 } = iaFixe([{ ...rep1, etat: 'Occasion : Très bon état', aspects: { Couleur: 'Blanc' } }]);
  const r3 = await MO.remplirAnnonceIa({ api: a3, images: ['x'], catalogue: { categorieId: '15709', chemin: 'Mode:Homme:Chaussures:Baskets', conditions: CONDITIONS, attributs: ATTRIBUTS } });
  dit(r3.ok && c3.prompt === 1 && r3.prop.etat === '3000' && r3.prop['asp:Couleur'] === 'Blanc', 'P3 catégorie déjà connue ⇒ UNE demande pour toute l’annonce ; état officiel ⇒ son id', { c3, p: r3.prop });
  const sch = c3.schemas[0] || {};
  const motsOk = (s) => { const permis = new Set(['type', 'properties', 'required', 'items', 'enum', 'maxItems', 'minItems', 'minimum', 'maximum', 'maxLength', 'minLength', 'additionalProperties']);
    const v = (o, dansProps) => !o || typeof o !== 'object' || Object.entries(o).every(([k, x]) => (dansProps || permis.has(k)) && (k === 'enum' || k === 'required' || v(x, k === 'properties' && !dansProps)) && (k !== 'additionalProperties' || dansProps || x === false)); return v(s, false); };
  dit(motsOk(sch) && JSON.stringify(sch).length <= 12000 && !('prix' in (sch.properties || {})) && !('prixEstime' in (sch.properties || {})), 'P3 schéma : une FORME que le serveur accepte (≤ 12 000), jamais de prix demandé', sch);
  const { api: a4, c: c4 } = iaFixe([rep1], { echoue: 1 });
  const r4 = await MO.remplirAnnonceIa({ api: a4, images: ['x'], catalogue: {} });
  dit(!r4.ok && r4.raison === 'panne' && c4.prompt === 1, 'P3 l’IA échoue ⇒ rien de posé, la raison dite', r4);
  const { api: a5 } = iaFixe([rep1, rep3], { echoue: 2 });
  const r5 = await MO.remplirAnnonceIa({ api: a5, images: ['x'], catalogue: {}, chercherCategories: async () => SUGG });
  dit(r5.ok && r5.partiel && r5.prop.titre && !r5.prop.categorie, 'P3 échec en cours ⇒ le partiel validé gardé, dit « partiel »', r5);

  // P4 — la fusion
  const prop = { titre: 'IA titre', description: 'IA desc', 'asp:Marque': 'Nike', etat: '3000' };
  const f1 = PA.fusionnerIa({ valeurs: { titre: '', description: 'Son texte', 'asp:Marque': '', etat: '' }, touches: new Set(['asp:Marque']), posees: {}, prop });
  dit(f1.patch.titre === 'IA titre' && !('asp:Marque' in f1.patch) && !('description' in f1.patch) && f1.patch.etat === '3000',
    'P4 champ TOUCHÉ (même vidé) jamais réécrit ; champ qu’il a rempli jamais réécrit ; vide non touché ⇒ rempli', f1);
  const f2 = PA.fusionnerIa({ valeurs: { titre: 'Ancien IA' }, touches: new Set(), posees: { titre: 'Ancien IA' }, prop: { titre: 'Nouveau IA' } });
  const f3 = PA.fusionnerIa({ valeurs: { titre: 'Ancien IA modifié' }, touches: new Set(), posees: { titre: 'Ancien IA' }, prop: { titre: 'Nouveau IA' } });
  dit(f2.patch.titre === 'Nouveau IA' && !('titre' in f3.patch), 'P4 une proposition IA intacte se remplace ; changée par lui, jamais', { f2, f3 });
  const b = PA.bilanIa({ rempli: ['titre'], aVerifier: ['titre', 'etat', 'asp:Couleur'], touches: new Set(['asp:Couleur']) });
  dit(b.remplis === 1 && b.verifier === 1 && b.aVerifier[0] === 'etat', 'P4 bilan : un champ rempli ou touché n’est plus « à vérifier »', b);

  // P5 — l'état officiel
  const dC = ET.definitionEtat('Occasion : Très bon état', 'Mode:Homme:Chaussures:Baskets');
  const dV = ET.definitionEtat('Occasion - Parfait état', 'Mode:Femme:Vêtements:Robes');
  dit(dC && /Légèrement utilisées/.test(dC.texte) && dV && /parfait état/i.test(dV.texte) && dC.source.startsWith('https://www.ebay.fr/help/'), 'P5 définition de la famille (chaussures, vêtements), source ebay.fr', { dC, dV });
  dit(ET.definitionEtat('Occasion : Très bon état', 'Maison:Cuisine') === null && ET.definitionEtat('Occasion - État correct', 'Mode:Homme:Chaussures:Baskets') === null,
    'P5 famille inconnue ou nom d’une autre famille ⇒ AUCUNE définition');
  dit(ET.etatDeLaListe('Occasion : Bon état', CONDITIONS) === '4000' && ET.etatDeLaListe('Bon', CONDITIONS) === '' && ET.etatDeLaListe('9999', CONDITIONS) === '', 'P5 l’état seulement parmi ceux d’eBay pour la catégorie');

  // P6 — description
  const modele = 'Bonjour !\n{description}\n\n{mesures}\n\nEnvoi sous 48 h. Retours acceptés 30 jours.';
  const d1 = DE.composerDescriptionIa({ texteIa: 'Belle veste.', modele, mesures: 'Mesures à plat\n• Longueur : 70 cm' });
  const d2 = DE.composerDescriptionIa({ texteIa: 'Belle veste.', modele: 'Mes conditions : envoi soigné.' });
  dit(d1.startsWith('Bonjour !\nBelle veste.') && d1.endsWith('Envoi sous 48 h. Retours acceptés 30 jours.') && d1.includes('• Longueur : 70 cm')
    && d2.startsWith('Belle veste.') && d2.endsWith('Mes conditions : envoi soigné.'), 'P6 SON modèle gardé mot pour mot ; sans {description}, le texte de l’IA au-dessus', { d1, d2 });
  const piege = 'Titre\n• <img src=x onerror=alert(1)>\n• <a href="http://x">lien</a>\n\n<iframe src="javascript:alert(1)"></iframe> <form>';
  const h = DE.htmlMobile(piege);
  dit(DE.codeRefuse(h).length === 0 && /font-size:16px/.test(h) && /<ul/.test(h) && !/width:\d+px/.test(h), 'P6 HTML mobile : 16 px, listes, aucune largeur fixe, AUCUN code refusé même piégé', { h: h.slice(0, 300), r: DE.codeRefuse(h) });
  dit(DE.codeRefuse('<p onclick="x">a</p><script></script><a href="https://x">').length === 3, 'P6 le détecteur de code refusé voit script, événement, lien');

  // P7 — mesures
  dit(ME.formeVetement('Mode:Homme:Chaussures:Baskets') === '' && ME.formeVetement('Mode:Homme:Vêtements:Vestes') === 'haut' && ME.formeVetement('Mode:Femme:Jeans') === 'bas',
    'P7 forme : aucune mesure pour une chaussure ; haut, bas');
  const m = ME.mesuresDeIa({ longueur: 70, aisselles: 0, epaules: 400, manches: '61,5' }, 'haut');
  dit(m.valeurs.longueur === 70 && m.valeurs.manches === 61.5 && m.aVerifier.includes('aisselles') && m.aVerifier.includes('epaules'), 'P7 0 ou hors bornes ⇒ vide, « À vérifier »', m);

  // P8 — photos (pixels inventés)
  const img = (w, h, f) => { const p = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b2] = f(x, y); const i = (y * w + x) * 4; p[i] = r; p[i + 1] = g; p[i + 2] = b2; p[i + 3] = 255; } return p; };
  const net = img(64, 64, (x, y) => ((x >> 1) + (y >> 1)) % 2 ? [250, 250, 250] : [10, 10, 10]);
  const flou = img(64, 64, (x) => [100 + x, 100 + x, 100 + x]);
  const fondColore = img(64, 64, (x, y) => (x < 8 || y < 8 || x > 55 || y > 55) ? [(x * 37) % 255, 20, (y * 53) % 255] : [128, 128, 128]);
  const vNet = PH.verdictPhoto({ largeur: 1600, hauteur: 1600, nettete: PH.nettete(net, 64, 64), fond: PH.fond(net, 64, 64), principale: false });
  const vFlou = PH.verdictPhoto({ largeur: 300, hauteur: 450, nettete: PH.nettete(flou, 64, 64), principale: false });
  const vFond = PH.verdictPhoto({ largeur: 1600, hauteur: 1600, nettete: PH.nettete(net, 64, 64), fond: PH.fond(fondColore, 64, 64), principale: true });
  const cles = (v) => v.points.map((x) => x.cle).sort().join(',');
  dit(vNet.ok === true && cles(vFlou) === 'floue,pasCarree,petite' && cles(vFond) === 'fond', 'P8 photos : nette et carrée ⇒ bonne ; petite / pas carrée / floue ; fond chargé sur la principale', { vNet, vFlou, vFond });
  dit(PH.verdictPhoto({}).ok === null, 'P8 une photo illisible n’est jamais « bonne »');

  // P9 — ce que tu recevras
  const pasLu = RE.ceQueTuRecevras({ prix: '50', modele: PF.modeleFraisEbay({ commandes: null, statut: '' }) });
  const pro = RE.ceQueTuRecevras({ prix: '50', modele: PF.modeleFraisEbay({ commandes: null, statut: 'pro', categorieId: '15709' }) });
  const part = RE.ceQueTuRecevras({ prix: '50', modele: PF.modeleFraisEbay({ commandes: null, statut: 'particulier' }) });
  dit(pasLu.etat === 'pasLu' && pasLu.netC === undefined && pasLu.fraisC === undefined, 'P9 statut et ventes pas lus ⇒ « — » (jamais 0 €)', pasLu);
  dit(pro.etat === 'ok' && pro.source === 'estime' && pro.fraisC === Math.round(5000 * 0.1235) + 35 && /^https:\/\/www\.ebay\.fr\//.test(pro.lien) && part.fraisC === 0,
    'P9 grille officielle datée (pro baskets 12,35 % + 0,35 € ; particulier 0) avec sa source', { pro, part });

  // P10 — semblable
  const s = SE.brouillonSemblable({ id: 'b1', photos: ['https://i/1.jpg'], numero: '125', pairId: 'p1', itemId: '1234', titre: 'Veste', categorie: { id: '57988' }, aspects: { Taille: 'M', Marque: 'Zara' }, prix: '30', lot: ['1', '2'] }, { nouvelId: 'b2' });
  dit(s.id === 'b2' && s.photos.length === 0 && !('numero' in s) && !('pairId' in s) && !('itemId' in s) && !('lot' in s) && s.titre === 'Veste' && s.aspects.Marque === 'Zara',
    'P10 « semblable » : champs repris ; ni photos, ni N°, ni article relié, ni annonce eBay, ni lot', s);
  dit(s.ia.aVerifier.includes('asp:Taille') && s.ia.aVerifier.includes('prix') && !s.ia.aVerifier.includes('asp:Marque'), 'P10 ce qui varie (taille) et le prix ⇒ « À vérifier »', s.ia);

  // P11 — groupé
  const arts = [{ id: 'a', num: '1' }, { id: 'a', num: '1' }, { id: 'b', num: '2' }, { id: 'c', num: '3' }, { id: 'd', num: '4' }, { id: 'e', num: '5' }];
  const appels = [];
  const g = await GR.executerGroupe({ articles: arts, dejaSurEbay: (x) => x.id === 'b', remplir: async (x) => { appels.push(x.id); if (x.id === 'c') return { ok: false, raison: 'panne' }; if (x.id === 'd') return { ok: false, raison: 'epuise' }; return { ok: true, aVerifier: ['etat'] }; } });
  const et = Object.fromEntries(g.lignes.map((l) => [l.id, l.etat]));
  dit(appels.join() === 'a,c,d' && et.a === 'verifier' && et.b === 'deja' && et.c === 'echec' && et.d === 'echec' && et.e === 'pasFait' && g.lignes.length === 5,
    'P11 groupé : doublon et déjà en ligne sautés ; un échec n’arrête pas ; crédit épuisé ⇒ arrêt, le reste « pas fait »', { appels, g });
  dit(!GR.planLot([{ id: 'x' }]).ok && GR.planLot([{ id: 'x', num: '1' }, { id: 'y', num: '2' }]).numeros.join() === '1,2', 'P11 un lot : au moins 2 articles choisis par lui, leurs N°');

  // P12 — vocal
  const v1 = VO.lireCommande('Publie l’article 12 sur eBay à 39 €');
  const v2 = VO.lireCommande('publie le numéro B125 sur ebay à 39,50 euros');
  const v3 = VO.lireCommande('publie l’article 12 sur eBay');
  const v4 = VO.lireCommande('publie l’article 12 à 39 €');
  dit(v1.ok && v1.numero === '12' && v1.prixC === 3900 && v1.site === 'ebay' && v2.ok && v2.numero === 'B125' && v2.prixC === 3950, 'P12 « publie l’article 12 sur eBay à 39 € » ⇒ N° 12, 39,00 € ; « B125 … 39,50 »', { v1, v2 });
  dit(!v3.ok && v3.manque.includes('prix') && !v4.ok && v4.manque.includes('site'), 'P12 un morceau manquant (prix, site) ⇒ rien ne se fait, ce qui manque est dit', { v3, v4 });

  // P14 — la question du prix
  const q1 = PX.questionPrixEbay({ prix: '39', plancherC: 4000 }), q2 = PX.questionPrixEbay({ prix: '45', plancherC: 4000 }), q3 = PX.questionPrixEbay({ prix: '45', plancherC: 4000, oui: 45 }), q4 = PX.questionPrixEbay({ prix: '46', oui: 45 });
  dit(q1.etat === 'sousPlancher' && q2.etat === 'aDemander' && q3.etat === 'accorde' && q4.etat === 'aDemander' && PX.questionPrixEbay({ prix: '' }).etat === 'sansPrix',
    'P14 « Tu es d’accord avec ce prix ? » : jamais de oui sous SON prix minimum ; le oui vaut pour CE prix (changé ⇒ redemandé)', { q1, q2, q3, q4 });

  // P13 — l'écran (source)
  const src = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); } catch (_) { return ''; } };
  const eb = src('src/ecrans/Ebay.jsx') + src('src/ebay/publierIa/useAidesIaEbay.jsx'); const bloc = src('src/ebay/publierIa/AidesIaEbay.jsx');
  dit(/<AidesIaEbay\b/.test(eb) && /useAidesIaEbay\(/.test(eb) && /porteAidesEbay\(/.test(eb) && /aides\.toucher\('titre'\)/.test(eb) && /aides\.toucher\('asp:' \+ a\.nom\)/.test(eb), 'P13 le bloc « L’IA remplit l’annonce » est monté dans la publication eBay, porte lue');
  dit(/BoutonIaHorsOffre/.test(bloc) && /aidesActives\(/.test(bloc), 'P13 hors offre : visible, éteint, avec la carte Tout VRM (BoutonIaHorsOffre)');
  dit(/fusionnerIa\(\{[^}]*touches/.test(eb + bloc), 'P13 la fusion reçoit SES touches (aucun champ touché réécrit à l’écran)');
  dit(!/remplirFiche|reglesEbay\(|sansIa\s*\?/.test(bloc), 'P13 aucune version « règles » : hors offre, rien n’est rempli');
  return rouges;
}

(async () => {
  console.log('Audit — l’IA aide à publier sur eBay (19,99), IA simulée');
  const r = await passe(null);
  console.log(r ? `\n❌ ${r} rouge(s)` : '\n✅ tout vert');
  if (PROUVE) {
    let manque = 0;
    for (const k of Object.keys(MUTATIONS)) { const n = await passe(k); console.log(`  ${n ? '✅' : '❌'} mutation ${k} ⇒ ${n} rouge(s)`); if (!n) manque++; }
    console.log(manque ? `\n❌ --prouve : ${manque} mutation(s) non attrapée(s)` : '\n✅ --prouve : chaque mutation rougit');
    if (manque) process.exitCode = 1;
  }
  if (r) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
