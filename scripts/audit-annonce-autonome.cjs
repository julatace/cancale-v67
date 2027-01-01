#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// audit-annonce-autonome (22 déc. 2026) — l'annonce que VRM fait SEULE et ne demande que quand elle bute.
// EXÉCUTE les vrais modules (esbuild) :
//   A. UNE porte (src/publier/moteurIA.js sur src/iaNavigateur.js) : Chrome seulement PRÊT ; l'abonné a l'IA en ligne, téléphone
//      compris ; jamais la phrase « Chrome pour ordinateur » à un abonné, dite UNE fois aux autres ; les doublons retirés.
//   B. LA DOUBLE LECTURE (autonomie.js) : deux lectures concordantes ⇒ sûr sans toucher ; divergence ou une vide ⇒ UNE question,
//      jamais une valeur ; la série : une seule notification.
//   C. LE PRIX PROPOSÉ (prixDepart.js, décision du 22 déc. soir) : SES ventes (5 datées, modèle sûr sinon marque) ⇒ médiane ; sinon
//      achat × SA marge ; sinon l'estimation « à vérifier », jamais autonome ; jamais sous le plancher (prix mini, sinon achat + 10 %) ;
//      la preuve ; jamais un prix venu du modèle.
//   D. LES DÉFAUTS (defauts.js) : 50 descriptions d'un faux modèle qui invente des défauts ⇒ aucune phrase de défaut ne passe
//      sans « Garder » ; confiance basse ou sans photo ⇒ rien ; gardé + neuf ⇒ incohérent ; 5 langues.
//   E. LA DICTÉE (dictee.js) : les bons champs ; marque dite contre étiquette ⇒ question ; défaut dit gardé ; aucun réseau.
//   F. LA LANGUE (langueAnnonce.js) : défaut ⇒ langue du vendeur ; réglage + vinted.de ⇒ allemand.
//   G. LE GUIDE PHOTO (guidePhoto.js) : floue, sombre, coupée, étiquette manquante ; au plus une phrase ; « pas su » ⇒ rien.
// `--prouve` : chaque mutation doit rougir. Sur le code d'avant le 22 déc., les modules n'existent pas : l'audit ne se construit pas.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');
let MUT_LUE = null;   // la mutation en cours s'applique aussi aux fichiers LUS (textes), pas seulement aux modules construits
const lire = (p) => { const s = fs.readFileSync(path.join(R, p), 'utf8'); return MUT_LUE && MUT_LUE[0] === p && s.includes(MUT_LUE[1]) ? s.replace(MUT_LUE[1], MUT_LUE[2]) : s; };

const MUTATIONS = {
  'chrome-telechargeable': ['src/iaNavigateur.js', "  if (etatChromeCourt(etatChrome) === 'pret') return 'chrome';", "  if (etatChromeCourt(etatChrome) !== 'absent') return 'chrome';"],
  'phrase-abonne': ['src/publier/moteurIA.js', "  if (abonne || moteur === 'chrome'", "  if (moteur === 'chrome'"],
  'phrase-toujours': ['src/publier/moteurIA.js', "  return m && m.phraseDite ? 'pourquoi' : 'dire';", "  return 'dire';"],
  'une-lecture-suffit': ['src/publier/autonomie.js', "  if (vi && lr.length === 1 && concordent(champ, vi, lr[0]))", "  if (vi)"],
  'marque-devinee': ['src/publier/autonomie.js', "  return { doute: true, propositions: [], question: 'etiquette' };", "  return { valeur: vi || lr[0] || '', sur: true, par: 'un' };"],
  'serie-notif-chacune': ['src/publier/autonomie.js', "notification: aRevoir.length ? { n: aRevoir.length, ids: aRevoir.map((x) => x.id) } : null", "notification: aRevoir.length ? aRevoir.map((x) => ({ n: 1, ids: [x.id] })) : null"],
  'prix-une-vente': ['src/publier/prixDepart.js', 'export const N_MIN = 5;', 'export const N_MIN = 1;'],
  // (23 déc.) l'achat + 10 % remis comme plancher du prix de départ ⇒ rouge.
  'prix-achat-plancher': ['src/publier/prixDepart.js', "  const pm = num(prixMini); if (pm != null && pm > 0) return Math.round(pm * 100) / 100;\n  return null;", "  const pm = num(prixMini); if (pm != null && pm > 0) return Math.round(pm * 100) / 100;\n  const pa = num(prixAchat); return pa != null && pa > 0 ? Math.ceil(pa * 110) / 100 : null;"],
  'prix-sous-plancher': ['src/publier/prixDepart.js', '  const auPlancher = (p) => (plancher != null && p < plancher ? arrondiHaut(plancher) : p);', '  const auPlancher = (p) => p;'],
  'prix-autre-marque': ['src/publier/prixDepart.js', '    const l = datees.filter((v) => cleMarque(v.marque || \'\') === bk);', '    const l = datees;'],
  'prix-non-datees': ['src/publier/prixDepart.js', ' && Number.isFinite(Number(v.ts)) && Number(v.ts) > 0);', ');'],
  'prix-estime-autonome': ['src/publier/prixDepart.js', "return fin({ prix: p, source: 'ia', aVerifier: true, autonome: false,", "return fin({ prix: p, source: 'ia', aVerifier: false, autonome: true,"],
  'prix-ordre': ['src/publier/prixDepart.js', '  const c = comparables(article, ventes);', '  if (num(estimationIA)) return fin({ prix: arrondiVinted(num(estimationIA)), source: \'ia\', aVerifier: true, autonome: false, raison: \'estimation\' });\n  const c = comparables(article, ventes);'],
  'prix-arrondi': ['src/publier/prixDepart.js', '  const pas = n < 20 ? 1 : n < 100 ? 5 : 10;\n  return Math.max(1, Math.round(n / pas) * pas);', '  return Math.round(n * 100) / 100;'],
  'defaut-filtre-mou': ['src/publier/defauts.js', "    const ph = phrasesDe(l).filter((p) => !phraseDeDefaut(p) ||", "    const ph = phrasesDe(l).filter((p) => true ||"],
  'defaut-seuil-bas': ['src/publier/defauts.js', 'export const SEUIL_DEFAUT = 0.8;', 'export const SEUIL_DEFAUT = 0.1;'],
  'defaut-sans-photo': ['src/publier/defauts.js', "if (!Number.isInteger(ph) || ph < 0 || ph >= nPhotos) continue;", "if (false) continue;"],
  'defaut-neuf-ok': ['src/publier/defauts.js', "  const neuf = /^neuf/.test(norm(etat));", "  const neuf = false;"],
  'defaut-ia-pose': ['src/publier/annonceVinted.js', "    if (k === 'defauts' && p.par !== 'saisi' && p.statut !== 'garde') continue;", ''],
  'dictee-contre-etiquette': ['src/publier/dictee.js', "    if (k === 'marque' && question) continue;", ''],
  'dictee-defaut-oublie': ['src/publier/dictee.js', "if (b && phraseDeDefaut(b)) out.defauts.push(", "if (false) out.defauts.push("],
  'langue-site-defaut': ['src/publier/langueAnnonce.js', '  if (reglage !== true) return lv;', ''],
  'en-ligne-completer-seul': ['src/iaEnLigneAnnonce.js', '    if (utilisee || !reste.length) return null;', '    if (!reste.length) return null;'],
  'moteur-nomme': ['src/i18n/langues/fr/annonceVinted.js', 'VRM remplit ta fiche pour toi.', 'VRM remplit ta fiche avec l’IA de Chrome.'],
  'en-ligne-photos': ['src/iaEnLigneAnnonce.js', 'export const PHOTOS_EN_LIGNE = 4;', 'export const PHOTOS_EN_LIGNE = 8;'],
  'en-ligne-plafond': ['api/_lib/plan-regle.js', 'annonce: 2, categorie: 6, reponse: 4', 'annonce: 8, categorie: 6, reponse: 4'],
  'guide-flou': ['src/publier/guidePhoto.js', "    if (mesure.nettete < SEUILS_GUIDE.flou) return 'na.guide.flou';", ''],
  'guide-pas-su': ['src/publier/guidePhoto.js', "  if (n >= 2 && ensemble.etiquetteLue === false) return 'na.guide.etiquette';", "  if (n >= 2 && !ensemble.etiquetteLue) return 'na.guide.etiquette';"],
};

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aa-')); const entree = path.join(dir, 'e.js');
  const mod = (n, p) => `export * as ${n} from ${JSON.stringify(path.join(SRC, p))};`;
  fs.writeFileSync(entree, [mod('N', 'iaNavigateur.js'), mod('MI', 'publier/moteurIA.js'), mod('AU', 'publier/autonomie.js'), mod('PD', 'publier/prixDepart.js'),
    mod('DF', 'publier/defauts.js'), mod('DI', 'publier/dictee.js'), mod('LA', 'publier/langueAnnonce.js'), mod('GP', 'publier/guidePhoto.js'),
    mod('AV', 'publier/annonceVinted.js'), mod('EL', 'iaEnLigneAnnonce.js'), mod('IF', 'atelier/iaFiche.js'), mod('AE', 'publier/annonceEnLigne.js'), `export * as PR from ${JSON.stringify(path.join(R, 'api', '_lib', 'plan-regle.js'))};`].join('\n'));
  const out = path.join(dir, 'b.cjs'); const m = mutation ? MUTATIONS[mutation] : null; MUT_LUE = m;
  await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent', loader: { '.jsx': 'jsx' },
    plugins: [{ name: 'a', setup(b) {
      b.onResolve({ filter: /App\.jsx$/ }, () => ({ path: 'app', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const SUPABASE_URL = "https://banc.invalid"; export const sbAuth = () => ({});', loader: 'js' }));
      if (m) b.onLoad({ filter: new RegExp(path.basename(m[0]).replace('.', '\\.') + '$') }, (a) => {
        if (!a.path.endsWith(m[0].split('/').join(path.sep))) return undefined;
        const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
        return { contents: s.replace(m[1], m[2]), loader: 'js' };
      });
    } }] });
  return require(out);
}

// Un faux navigateur : l'API Prompt avec l'état voulu.
const faux = (etat) => ({ LanguageModel: { availability: async () => etat, create: async () => ({ prompt: async () => '{}', destroy() {} }) }, navigator: { userAgent: 'iPhone' } });
const credit = { ok: true, actif: true, branche: true, illimite: true };
const pasAbonne = { ok: true, actif: false };

async function lancer(B) {
  const { N, MI, AU, PD, DF, DI, LA, GP, AV, EL, IF, AE, PR } = B; const res = [];
  const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d });
  // (23 déc., intégration IA) « pas su » ferme l'IA (plan-regle.js `iaPermise`) : le banc publie une offre qui la comprend (19,99 €).
  if (typeof N.poserPorteIA === 'function') N.poserPorteIA(() => true);   // la porte du plan est jugée par audit-ia-offre-app

  // ── A. LA PORTE ──
  dit(N.choisirMoteur({ etatChrome: 'disponible' }) === 'chrome', 'A Chrome prêt ⇒ Chrome');
  dit(N.choisirMoteur({ etatChrome: 'telechargeable', enLigne: credit }) === 'en-ligne', 'A Chrome téléchargeable + abonné ⇒ IA en ligne');
  dit(N.choisirMoteur({ etatChrome: 'telechargement', enLigne: pasAbonne }) === 'regles', 'A Chrome en téléchargement sans abonnement ⇒ pas Chrome');
  dit(N.choisirMoteur({ etatChrome: 'absente', enLigne: null }) === 'regles', 'A « pas su » n’est jamais du crédit');
  const tel = await MI.moteurIA({ w: faux('unavailable'), lireEnLigne: async () => credit });
  dit(tel.moteur === 'en-ligne' && !!tel.api, 'A un abonné sur TÉLÉPHONE a l’IA en ligne (aucune exclusion avant la porte)', tel.moteur);
  // (24 déc., ia-offertes-chrome) `moteurIA` charge la porte des annonces offertes, qui importe src/abonnement/porteIa.js : celui-ci
  // repose la porte du plan (pas su ⇒ fermée). Le banc la rouvre ici (la porte du plan est jugée par audit-ia-offre-app).
  if (typeof N.poserPorteIA === 'function') N.poserPorteIA(() => true);
  // (24 déc., ia-chrome-qualite) Chrome n'existe qu'à l'ordinateur (`chromePermisIci`) : le cas « à télécharger » est joué sur un ordinateur.
  const dl = await MI.moteurIA({ w: { ...faux('downloadable'), navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36' } }, lireEnLigne: async () => pasAbonne });
  dit(dl.moteur === 'telecharger' && dl.telecharger === true, 'A Chrome à télécharger sans abonnement ⇒ téléchargement PROPOSÉ', dl.moteur);
  dit(MI.phraseSansIA({ moteur: 'regles', abonne: true }) === null, 'A abonné : jamais « marche sur Chrome pour ordinateur »');
  dit(MI.phraseSansIA({ moteur: 'regles', abonne: false, memo: null }) === 'dire' && MI.phraseSansIA({ moteur: 'regles', abonne: false, memo: MI.noterPhraseDite(null) }) === 'pourquoi', 'A les autres : dite UNE fois, puis sous « Pourquoi ? »');
  const ip = lire('src/publier/iaPublier.js'), al = lire('src/publier/annonceLecture.js'), cp = lire('src/publier/categoriePropose.js'), pc = lire('src/publier/PropositionCategorie.jsx'), fi = lire('src/atelier/iaFiche.js');
  dit(!/chargerIaPack/.test(al + ip) && !/function (choisirUn|libellesUniques|lireJson|resumeArticle)\b/.test(ip), 'A doublons retirés (chargerIaPack, choisirUn, libellesUniques, lireJson, resumeArticle)');
  dit(/\.clone\(/.test(cp) && /measureInputUsage/.test(cp), 'A une question = un clone ; mesure du contexte avant d’envoyer');
  dit((pc.match(/new AbortController\(\)/g) || []).length >= 2 && /\.abort\(\)/.test(pc), 'A PropositionCategorie : AbortController au changement et au démontage');
  dit(!/appareilMobile\(\)/.test(fi.split('export const iaProposable')[1] ? fi.split('export const iaProposable')[1].split('\n')[0] : ''), 'A iaProposable ne teste plus le téléphone');

  // ── B. LA DOUBLE LECTURE ──
  const p1 = AU.planAnnonce({ lectures: { categorie: { ia: 'Hommes > Chaussures > Baskets', regles: ['Hommes > Chaussures > Baskets'] }, marque: { ia: 'Nike', regles: 'NIKE' }, taille: { ia: '42', regles: 'EU 42' } } });
  dit(p1.pret && p1.champs.marque.sur && p1.champs.marque.par === 'deux' && p1.champs.taille.sur, 'B deux lectures concordantes ⇒ sûr, sans toucher', p1);
  const p2 = AU.planAnnonce({ lectures: { categorie: { ia: 'Hommes > Chaussures > Baskets', regles: ['Hommes > Chaussures > Baskets'] }, marque: { ia: 'Nike', regles: 'Adidas' }, taille: { ia: '42', regles: '42' } } });
  dit(!p2.pret && p2.question.type === 'etiquette' && !p2.champs.marque, 'B marque divergente ⇒ « Prends l’étiquette en photo », aucune valeur', p2);
  const p3 = AU.planAnnonce({ lectures: { categorie: { ia: 'Femmes > Vêtements > Robes', regles: ['Femmes > Vêtements > Jupes'] }, marque: { ia: 'Zara', regles: 'Zara' }, taille: { ia: 'S', regles: 'S' } } });
  dit(p3.question && p3.question.type === 'choix-categorie' && p3.question.propositions.length === 2 && !p3.champs.categorie, 'B catégorie divergente ⇒ un choix entre 2 propositions', p3.question);
  const p4 = AU.planAnnonce({ lectures: { categorie: { ia: 'A > B', regles: ['A > B'] }, marque: { ia: 'Nike', regles: '' }, taille: { ia: '', regles: '42' } } });
  dit(!p4.pret && p4.doutes.includes('marque') && p4.doutes.includes('taille'), 'B une lecture vide ⇒ doute');
  dit(AU.planAnnonce({ lectures: { categorie: { saisi: 'X > Y' }, marque: { saisi: 'Nike', ia: 'Adidas' }, taille: { saisi: '40' } } }).pret, 'B ce qu’il a saisi (ou dit) n’est jamais remis en doute');
  const bs = AU.bilanSerie([{ id: 1, plan: p1 }, { id: 2, plan: p2 }, { id: 3, plan: p3 }]);
  dit(bs.prets.length === 1 && bs.aRevoir.length === 2 && bs.notification && bs.notification.n === 2 && !Array.isArray(bs.notification), 'B série : seules les douteuses remontent, UNE notification', bs);
  dit(AU.vueApresAnalyse({ plan: p1, premiereFois: true }) === 'pas-a-pas' && AU.vueApresAnalyse({ plan: p1 }) === 'pret' && AU.vueApresAnalyse({ plan: p2 }) === 'question', 'B pas à pas la 1re fois, sinon « Prêt à publier »');

  // ── C. LE PRIX (22 déc. soir, décision de Julien : SES ventes, sinon achat × SA marge, sinon estimation « à vérifier ») ──
  const J = 86400000, T0 = Date.UTC(2026, 10, 1);
  const V = (prix, o = {}) => ({ prix, ts: T0 + prix * J, marque: 'Nike', titre: 'Nike Air Max 90 ' + prix, numero: String(prix), ...o });
  const art = { marque: 'Nike', titre: 'Nike Air Max 90 blanches', categorie: 'Hommes > Chaussures > Baskets', taille: '42', etat: 'Très bon état' };
  const r4 = PD.prixDepart(art, [V(40), V(45), V(50), V(55)]);
  dit(r4.prix === null && r4.source === null, 'C moins de 5 ventes datées comparables ⇒ AUCUN prix (ni achat, ni estimation)', r4);
  const nonDatees = PD.prixDepart(art, [V(40, { ts: null }), V(45, { ts: null }), V(50, { ts: null }), V(55, { ts: null }), V(60, { ts: null })]);
  dit(nonDatees.prix === null, 'C des ventes SANS date ne comptent pas', nonDatees);
  const r5 = PD.prixDepart(art, [V(40), V(45), V(48), V(55), V(60), V(300, { marque: 'Adidas', titre: 'Adidas Samba 300' })]);
  dit(r5.prix === 50 && r5.source === 'ventes' && r5.niveau === 'modele' && r5.n === 5 && r5.mediane === 48 && r5.autonome === true && !r5.aVerifier && r5.preuve.length === 5, 'C règle 1 : 5 ventes du même modèle sûr (autre marque écartée), médiane 48 ⇒ 50 €, preuve, autonome', r5);
  const rMarque = PD.prixDepart({ marque: 'Nike', titre: 'Sweat Nike' }, [V(20, { titre: 'Nike pull' }), V(25, { titre: 'Nike tee' }), V(30, { titre: 'Nike short' }), V(35, { titre: 'Nike veste' }), V(40, { titre: 'Nike sac' })]);
  dit(rMarque.source === 'ventes' && rMarque.niveau === 'marque' && rMarque.prix === 30, 'C sans modèle sûr : même MARQUE lue (5 ventes datées), médiane', rMarque);
  const rMix = PD.prixDepart({ marque: 'Nike', titre: 'Sweat Nike' }, [V(20, { titre: 'Nike pull' }), V(25, { titre: 'Nike tee' }), V(30, { titre: 'Nike short' }), V(35, { titre: 'Nike veste' }), V(90, { marque: 'Adidas', titre: 'Adidas sac' }), V(95, { marque: 'Adidas', titre: 'Adidas veste' })]);
  dit(rMix.prix === null, 'C 4 ventes de SA marque + 2 d’une autre marque ⇒ pas assez : aucun prix (une autre marque ne compte jamais)', rMix);
  // (23 déc.) le plancher du prix de départ est SON prix mini ; le prix d'achat n'en est plus un (l'achat + 10 % est retiré).
  const rp = PD.prixDepart(art, [V(40), V(45), V(48), V(55), V(60)], { prixMini: 66 });
  const rpA = PD.prixDepart(art, [V(40), V(45), V(48), V(55), V(60)], { prixAchat: 60 });
  dit(rp.prix >= 66 && rp.min >= 66 && rpA.prix < 66, 'C jamais sous SON prix mini ; le prix d’achat seul ne remonte plus le prix', [rp, rpA]);
  const rpm = PD.prixDepart(art, [V(40), V(45), V(48), V(55), V(60)], { prixAchat: 60, prixMini: 80 });
  dit(rpm.prix >= 80 && rpm.plancher === 80, 'C le prix mini posé est LE plancher (avant l’achat + 10 %)', rpm);
  const rm = PD.prixDepart(art, [V(40)], { prixAchat: 30 });
  dit(rm.source === 'marge' && rm.prix === 45 && rm.autonome === true && rm.marge === 1.5, 'C règle 2 : sans ventes, achat 30 × marge 1,5 ⇒ 45 €, autonome', rm);
  const rm2 = PD.prixDepart(art, [], { prixAchat: 30, marge: 2 });
  dit(rm2.prix === 60 && PD.margeCible('x') === 1.5 && PD.margeCible(9) === 1.5, 'C SA marge cible (2 ⇒ 60 €) ; fausse ou hors bornes ⇒ 1,5', rm2);
  const ri = PD.prixDepart(art, [], { estimationIA: 47 });
  dit(ri.source === 'ia' && ri.aVerifier === true && ri.autonome === false && ri.prix === 45, 'C règle 3 : l’estimation de l’IA ⇒ « à vérifier », JAMAIS autonome', ri);
  const riPl = PD.prixDepart(art, [], { estimationIA: 20, prixMini: 35 });
  dit(riPl.prix >= 35, 'C l’estimation non plus ne passe jamais sous le plancher', riPl);
  dit(PD.prixDepart(art, [V(40), V(45), V(48), V(55), V(60)], { estimationIA: 900 }).source === 'ventes' && PD.prixDepart(art, [], { prixAchat: 30, estimationIA: 900 }).source === 'marge', 'C l’ordre : ventes, puis marge, puis estimation');
  dit(PD.arrondiVinted(13.4) === 13 && PD.arrondiVinted(47) === 45 && PD.arrondiVinted(148) === 150, 'C arrondi Vinted (1 €, 5 €, 10 €)');
  dit(!AV.proposerAnnonce({ props: { prix: { valeur: '70', sur: true, par: 'ia' } }, ctx: null }).prix, 'C proposerAnnonce ne pose jamais un prix venu du modèle (seule la règle du prix l’utilise, « à vérifier »)');

  // ── D. LES DÉFAUTS ──
  const inventes = ['Petit défaut sur la semelle.', 'Traces d’usure visibles, voir photos.', 'Légère tache au col.', 'Quelques bouloches.', 'Un petit trou discret.', 'Small stain on the sleeve.', 'Signs of wear.', 'Pequeña mancha en la manga.', 'Piccola macchia sulla manica.', 'Kleiner Fleck am Ärmel.'];
  const bons = ['Baskets Nike blanches, taille 42.', 'Très bon état, portées quelques fois.', 'Envoi rapide et soigné.'];
  let passent = 0; const exemples = [];
  for (let i = 0; i < 50; i++) {
    const d = [bons[i % 3], inventes[i % inventes.length], bons[(i + 1) % 3], inventes[(i * 7) % inventes.length]].join(' ');
    const f = DF.filtrerDefauts(d, []);
    if (inventes.some((x) => f.includes(x.replace(/\.$/, '')))) { passent++; exemples.push(f); }
    if (!f.includes('Baskets Nike blanches') && i % 3 === 0) { passent++; exemples.push('bon retiré : ' + f); }
  }
  dit(passent === 0, 'D 50 descriptions d’un faux modèle : aucune phrase de défaut ne passe sans « Garder » (5 langues)', exemples.slice(0, 3));
  dit(DF.filtrerDefauts('Jean bleu. Petit trou au genou gauche. Coupe droite.', ['Petit trou au genou gauche']).includes('Petit trou au genou gauche'), 'D une phrase GARDÉE passe');
  dit(!DF.phraseDeDefaut('Marque de qualité, coupe droite.'), 'D « marque » n’est pas un défaut');
  const vus = [{ type: 'tache', phrase: 'Tache sur la manche', confiance: 0.95, photo: 1, zone: { x: .2, y: .3, w: .1, h: .1 } }, { type: 'tache', phrase: 'Tache au col', confiance: 0.4, photo: 0 }, { type: 'trou', phrase: 'Trou au dos', confiance: 0.9, photo: 7 }, { type: 'usure-normale', phrase: 'Usure', confiance: 1, photo: 0 }];
  const pr = DF.defautsProposes(vus, 3);
  dit(pr.length === 1 && pr[0].photo === 1 && pr[0].statut === 'propose' && pr[0].zone, 'D seulement un défaut NET, confiance ≥ seuil, VU sur une photo existante', pr);
  dit(DF.phrasesGardees(pr).length === 0 && DF.phrasesGardees(DF.deciderDefaut(pr, pr[0].id, 'garde')).length === 1, 'D rien n’entre sans SON toucher « Garder »');
  dit(DF.incoherenceEtat('Neuf avec étiquette', DF.deciderDefaut(pr, pr[0].id, 'garde')) && !DF.incoherenceEtat('Bon état', DF.deciderDefaut(pr, pr[0].id, 'garde')), 'D défaut gardé + « Neuf » ⇒ incohérence signalée');
  const vf = IF.validerFiche({ marque: { valeur: 'Nike', sur: true }, defauts: { valeur: 'tache énorme', sur: true }, defautsVus: vus }, 3);
  dit(!vf.defauts.valeur && vf.defautsVus.length === 1, 'D la lecture de la photo ne pose JAMAIS un défaut en texte libre', vf.defauts);
  const pa = AV.proposerAnnonce({ props: { defauts: { valeur: 'usure du talon', sur: true, par: 'ia' } }, ctx: null });
  dit(!pa.defauts, 'D proposerAnnonce : un défaut de l’IA n’entre jamais seul', pa.defauts);
  const el = EL.validerAnnonce({ titre: 'x', description: 'Pull Ralph Lauren bleu marine. Légère tache sur la manche, voir photos. Coupe droite.', marque: '', motsCles: [] }, {});
  dit(el && !/tache|voir photos/i.test(el.description || ''), 'D IA en ligne : les phrases de défaut sont retirées (filtre de sortie + contrôle « rien d’inventé »)', el && el.description);

  // ── E. LA DICTÉE ──
  const lu = DI.lireDictee('veste Carhartt taille M, très bon état, petite tache sur la manche, noire', { marques: ['Carhartt', 'Nike'] });
  dit(lu.marque === 'Carhartt' && lu.taille === 'M' && lu.etat === 'Très bon état' && lu.couleur === 'Noir' && lu.defauts.length === 1, 'E un texte dicté remplit marque, taille, état, couleur, défaut', lu);
  const po = DI.poserDictee(lu, { etiquette: { valeur: 'Nike', sur: true } });
  dit(po.question && po.question.champ === 'marque' && !po.champs.marque && po.champs.taille === 'M', 'E marque dite contre l’étiquette lue nettement ⇒ question, jamais posée', po);
  dit(DI.poserDictee(lu, {}).champs.marque === 'Carhartt' && DI.poserDictee(lu, {}).marques.marque === 'sur', 'E sans conflit : ce qu’il dit est sûr');
  dit(/Petite tache sur la manche/.test(DI.poserDictee(lu, {}).champs.defauts || ''), 'E un défaut DIT est gardé d’office');
  dit(DI.poserDictee(lu, { saisis: { taille: 'L' } }).champs.taille === undefined, 'E ce qu’il a tapé n’est jamais réécrit par la dictée');
  const srcD = lire('src/publier/dictee.js') + lire('src/dicteeNavigateur.js') + lire('src/publier/AnnonceAutonome.jsx');
  dit(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(srcD.replace(/\/\/.*$/gm, '')), 'E aucun appel réseau pour la dictée');

  // ── F. LA LANGUE ──
  dit(LA.langueAnnonce({ vendeur: 'de', domaine: 'www.vinted.fr' }) === 'de', 'F par défaut : la langue du VENDEUR');
  dit(LA.langueAnnonce({ vendeur: 'fr', reglage: true, domaine: 'www.vinted.de' }) === 'de' && LA.langueAnnonce({ vendeur: 'fr', reglage: true, domaine: 'vinted.co.uk' }) === 'en', 'F réglage allumé + vinted.de ⇒ allemand ; .co.uk ⇒ anglais');
  dit(LA.langueAnnonce({ vendeur: 'it', reglage: true, domaine: '' }) === 'it', 'F site inconnu ⇒ la langue du vendeur');

  // ── G. LE GUIDE PHOTO ──
  const img = (w, h, f) => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y); const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } return { data: d, width: w, height: h }; };
  const net = img(64, 64, (x, y) => (x > 16 && x < 48 && y > 16 && y < 48 ? ((x + y) % 2 ? 30 : 220) : 235));
  const flou = img(64, 64, () => 180);
  const sombre = img(64, 64, (x, y) => (x > 16 && x < 48 && y > 16 && y < 48 ? ((x + y) % 2 ? 0 : 90) : 20));
  const coupe = img(64, 64, (x, y) => (x < 40 ? ((x + y) % 2 ? 30 : 220) : 235));
  dit(GP.conseilPhoto(GP.mesurerPhoto(net), { nPhotos: 1 }) === null, 'G photo nette, claire, entière ⇒ rien à dire');
  dit(GP.conseilPhoto(GP.mesurerPhoto(flou), {}) === 'na.guide.flou', 'G photo floue ⇒ « refais-la »');
  dit(GP.conseilPhoto(GP.mesurerPhoto(sombre), {}) === 'na.guide.sombre', 'G trop sombre');
  dit(GP.conseilPhoto(GP.mesurerPhoto(coupe), {}) === 'na.guide.coupe', 'G article coupé');
  dit(GP.conseilPhoto(GP.mesurerPhoto(net), { nPhotos: 3, etiquetteLue: false }) === 'na.guide.etiquette' && GP.conseilPhoto(GP.mesurerPhoto(net), { nPhotos: 3, etiquetteLue: null }) === null, 'G étiquette manquante seulement si lue « non », jamais sur « pas su »');
  dit(GP.conseilPhoto(GP.mesurerPhoto(net), { nPhotos: 3, categorie: 'Hommes > Chaussures > Baskets', vues: { semelle: false } }) === 'na.guide.semelle', 'G chaussures sans semelle ⇒ « Ajoute la semelle »');
  // ── H. L'IA EN LIGNE EN UNE REQUÊTE (22 déc., coût) ──
  const req = [];
  const fetcher = async (u, init) => { const c = JSON.parse(init.body); req.push(c); return { json: async () => ({ ok: true, texte: JSON.stringify({ titre: 'x', description: 'Veste Carhartt marron, taille M. Petite tache au col, voir photos.', motsCles: ['veste carhartt', 'veste marron', 'veste homme', 'veste taille m', 'veste travail'],
    categorie: 'Hommes > Vêtements > Vestes', marque: 'Carhartt', taille: 'M', etat: 'Bon état', couleurs: ['Marron'], matiere: '', defautsVus: [{ type: 'tache', phrase: 'Tache au col', confiance: 0.9, photo: 3 }, { type: 'tache', phrase: 'Trace', confiance: 0.3, photo: 0 }] }) }) }; };
  const ae = await AE.annonceEnLigneIci({ images: ['a', 'b', 'c', 'd', 'e', 'f'], numero: '125', feuilles: [{ chemin: 'Hommes > Vêtements > Vestes' }], marquesSiennes: ['Carhartt'], fetcher });
  dit(req.length === 1 && req[0].images.length === 4 && req[0].images[3] === 'f' && !req[0].systeme, 'H UNE requête, ≤ 4 photos (dont la dernière, l’étiquette), aucune consigne envoyée', req.map((x) => x.images));
  dit(ae && ae.annonce.marque === 'Carhartt' && ae.annonce.etat === 'Bon état' && ae.annonce.taille === 'M' && ae.annonce.categorie === 'Hommes > Vêtements > Vestes', 'H tous les champs rendus et vérifiés par les règles (catégorie, marque, taille, état)', ae && ae.annonce);
  dit(ae && !/tache|voir photos/i.test(ae.annonce.description) && ae.annonce.defautsVus.length === 1 && ae.annonce.defautsVus[0].statut === 'propose', 'H défaut : retiré du texte, proposé seulement s’il est net et sur sa photo', ae && ae.annonce);
  dit(PR.IA_DEMANDES_PAR_GENERATION.annonce === 2, 'H le serveur : 2 demandes au plus par annonce (une, plus une sur SA demande)');
  // La 2e requête : seulement un champ obligatoire vide, seulement sur SON toucher, une fois, la MÊME génération, les champs manquants seuls.
  const req2 = []; let tour = 0;
  const fetcher2 = async (u, init) => { const c = JSON.parse(init.body); req2.push(c); tour++;
    return { json: async () => ({ ok: true, texte: JSON.stringify(tour === 1 ? { titre: 'x', description: '', motsCles: [], categorie: 'Hommes > Vêtements > Vestes', marque: '', taille: 'M', etat: '', couleurs: [], matiere: '', defautsVus: [] } : { marque: 'Carhartt', etat: 'Bon état', categorie: 'Autre' }) }) }; };
  const ae2 = await AE.annonceEnLigneIci({ images: ['a', 'b'], numero: '125', feuilles: [{ chemin: 'Hommes > Vêtements > Vestes' }], marquesSiennes: ['Carhartt'], fetcher: fetcher2 });
  const seule = req2.length;
  const comp = ae2 && ae2.completer ? await ae2.completer({ dejaLa: { etat: 'Très bon état' } }) : null;
  const encore = ae2 && ae2.completer ? await ae2.completer({}) : 'x';
  dit(seule === 1 && ae2 && ae2.manquants.join(',') === 'marque,etat', 'H un champ obligatoire vide ⇒ rien n’est relancé seul, les manquants sont dits', { seule, m: ae2 && ae2.manquants });
  dit(req2.length === 2 && req2[1].generation === req2[0].generation && Object.keys(req2[1].schema.properties).join(',') === 'marque' && comp && comp.marque === 'Carhartt' && !('categorie' in comp) && encore === null,
    'H la 2e requête (SON toucher) : même génération, seulement le champ encore vide, validée par les règles, jamais une 3e', { comp, schema: req2[1] && req2[1].schema });
  // (22 déc. soir, Julien : « ça fait pas très vendeur ») Le moteur reste invisible : aucun texte de l'annonce ne nomme
  // « IA de Chrome » ni « IA en ligne » (5 langues) ; seuls « proposé » / « à vérifier » marquent ce que VRM a rempli.
  const MOTEUR = /IA de Chrome|IA en ligne|Chrome[’']s AI|online AI|Chromes KI|KI von Chrome|Online-KI|IA di Chrome|IA online|IA en línea/i;
  const nomme = []; for (const lg of ['fr', 'en', 'es', 'it', 'de']) for (const f of ['enAttente', 'annonceVinted', 'atelierVente']) {
    const t = lire(`src/i18n/langues/${lg}/${f}.js`); for (const l of t.split('\n')) if (/^\s*"/.test(l) && MOTEUR.test(l)) nomme.push(`${lg}/${f}: ${l.trim().slice(0, 60)}`); }
  dit(!nomme.length, 'H aucun texte de l’annonce ne nomme le moteur (IA de Chrome / IA en ligne), 5 langues', nomme);
  const ea = lire('src/enAttente/EnAttente.jsx'), an = lire('src/serie/analyse.js');
  dit(/mo\.moteur === 'en-ligne'[\s\S]{0,900}annonceEnLigneIci/.test(ea) && /mo0\.moteur === 'en-ligne'[\s\S]{0,900}annonceEnLigneIci/.test(an), 'H Nouvel article et la série : l’IA en ligne passe par la requête unique');
  return res;
}

(async () => {
  if (!PROUVE) {
    const res = await lancer(await charger(null));
    for (const x of res) console.log(`  ${x.ok ? '✅' : '❌'} ${x.quoi}` + (x.ok || x.d === undefined ? '' : '\n       ' + JSON.stringify(x.d).slice(0, 400)));
    const r = res.filter((x) => !x.ok).length;
    console.log(`\n${r ? '❌' : '✅'} audit-annonce-autonome : ${res.length - r} verts, ${r} rouge(s)`);
    process.exit(r ? 1 : 0);
  }
  const base = await lancer(await charger(null)); const r0 = base.filter((x) => !x.ok).length;
  if (r0) { console.log(`❌ le code actuel n'est pas vert (${r0} rouge(s)) : preuve impossible`); process.exit(1); }
  let passent = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouges; try { rouges = (await lancer(await charger(m))).filter((x) => !x.ok).length; }
    catch (e) { const introuvable = /mutation introuvable/.test(String(e.message || e)); console.log(`  ${introuvable ? '❌' : '✅'} mutation « ${m} » : ${introuvable ? 'introuvable dans la source' : 'le code casse (' + String(e.message || e).slice(0, 80) + ')'}`); if (introuvable) passent++; continue; }
    console.log(`  ${rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges ? rouges + ' rouge(s)' : 'le banc reste vert'}`);
    if (!rouges) passent++;
  }
  console.log(passent ? `\n❌ ${passent} mutation(s) passent` : '\n✅ chaque mutation rougit l’audit');
  process.exit(passent ? 1 : 0);
})();
