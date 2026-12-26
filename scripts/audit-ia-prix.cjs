// ═══════════════════════════════════════════════════════════
//  AUDIT — LE PRIX CHOISI PAR L'IA, CONFIRMÉ AVANT DE PUBLIER (24 déc. 2026, lot ia-prix-propose — décisions de Julien)
//  « [l'IA] choisit le prix et après, juste, ça demande confirmation. Juste avant de publier. » ; « Marché + l'IA tranche » ;
//  « l'extension, faut pas qu'elle cherche » ; « c'est que sur l'estimation de l'IA » ; « il faut pas que ça coûte trop de tokens ».
//  REMPLACE l'interdiction « l'IA ne choisit jamais le prix » par le contrat : PROPOSÉ, FONDÉ, CONFIRMÉ AVANT PUBLICATION.
//  EXÉCUTE src/publier/prixIA.js, src/ebay/publierIa/prix.js et la VRAIE route serveur api/_lib/ia-en-ligne.js (faux fournisseur,
//  faux abonnement, aucune clé, aucun réseau) ; lit l'écran src/enAttente/EnAttente.jsx (commentaires retirés).
//   P1 aucune publication sans la confirmation : un prix proposé non confirmé ⇒ « demander » ; le « oui » vaut pour CE prix ;
//      une estimation de l'IA n'est JAMAIS posée seule (même « Valider le prix » éteint) ; SON prix tapé ⇒ aucune 2e question ;
//      eBay : la publication reste bloquée tant que le prix proposé attend son « oui » ;
//   P2 aucune proposition inventée : réponse illisible, refus, « 0 » (pas sûr) ⇒ null (jamais 0 €) ; une lecture ratée des ventes ⇒
//      aucun comparable inventé ; sans comparable ⇒ confiance « faible », forcée ;
//   P3 jamais sous le plancher (SON prix minimum), prix ET bas de fourchette, sur 400 tirages ;
//   P4 la raison affichée : ≤ 15 mots, sans lien ; la phrase du calcul (n ventes, fourchette, délai) vient des MÊMES nombres ;
//   P5 la demande bornée : ≤ 8 comparables d'une ligne, ≤ 1 400 caractères, même avec 60 ventes ; une autre marque n'entre pas ;
//      la médiane et la fourchette sont calculées EN CODE ; aucune photo ; la même entrée ⇒ le cache (aucun 2e appel) ;
//   S  le serveur : sorte « prix » comptée comme une ANNONCE (la porte 19,99 € / offertes à 9,99 € s'applique telle quelle ;
//      sans abonnement ⇒ 403, aucun appel) ; sortie plafonnée (`sortiePrix` ≤ 200 jetons) ; photo, contexte, mémoire ou texte trop
//      long ⇒ refusé (400, aucun appel) ; une demande par génération ;
//   E  l'écran : « Créer » (et « Publier tout seul ») passe par la garde de confirmation AVANT toute création ; la feuille
//      « Publier à ce prix ? » a ses deux gestes ; aucune requête vers Vinted ni eBay pour le prix ; textes par tr() en 5 langues.
//  `--prouve` : l'arbre d'AVANT doit rougir (lancé depuis lui) et chaque MUTATION doit rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const NM = fs.existsSync(path.join(R, 'node_modules', 'esbuild')) ? path.join(R, 'node_modules') : path.join(require.resolve('esbuild', { paths: [process.cwd()] }).split('node_modules')[0], 'node_modules');
const esbuild = require(path.join(NM, 'esbuild'));
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = {
  'confirmation-sautee': ['src/publier/prixIA.js', "  return { etat: 'demander', prix: p };", "  return { etat: 'accorde', prix: p };"],
  'ia-posee-seule': ['src/publier/prixIA.js', "  if (poseSeul === true && source !== 'ia')", '  if (poseSeul === true)'],
  'oui-autre-prix': ['src/publier/prixIA.js', '  if (oui != null && memePrix(oui, p))', '  if (oui != null)'],
  'zero-accepte': ['src/publier/prixIA.js', '  if (p0 == null || !(p0 >= 1) || p0 > 5000) return null;', '  if (p0 == null || p0 > 5000) return null;'],
  'confiance-pas-forcee': ['src/publier/prixIA.js', "  if (n === 0) confiance = 'faible';", ''],
  'sous-plancher': ['src/publier/prixIA.js', '  if (pl != null && prix < pl) prix = arrondiHaut(pl);', ''],
  'fourchette-sous-plancher': ['src/publier/prixIA.js', '  if (pl != null && min < pl) min = Math.min(prix, arrondiHaut(pl));', ''],
  'raison-longue': ['src/publier/prixIA.js', 'export const PRIX_IA_MOTS = 15;', 'export const PRIX_IA_MOTS = 60;'],
  'lignes-illimitees': ['src/publier/prixIA.js', '.slice(0, PRIX_IA_LIGNES).map', '.slice(0, 999).map'],
  'autre-marque': ['src/publier/prixIA.js', '  const choisis = memeModele.length ? memeModele : memeMarque;', '  const choisis = memeModele.length ? memeModele : brut;'],
  'sans-cache': ['src/publier/prixIA.js', '  if (enCache) return', '  if (false && enCache) return'],
  'ebay-pas-bloque': ['src/ebay/publierIa/prix.js', "(q.etat === 'aDemander' || q.etat === 'sousPlancher')", '(false)'],
  'ebay-estimation-sous-plancher': ['src/ebay/publierIa/prix.js', '{ plancher: mini, nComparables', '{ plancher: null, nComparables'],
  'serveur-sortie': ['api/_lib/ia-en-ligne.js', "const sortieMax = sorte === 'prix' ? IA_BORNES.sortiePrix :", "const sortieMax = sorte === 'prix' ? IA_BORNES.sortieAnnonce :"],
  'serveur-photos': ['api/_lib/ia-en-ligne.js', "  if (sorte === 'prix' && (brut.length > IA_BORNES.textePrix", "  if (false && sorte === 'prix' && (brut.length > IA_BORNES.textePrix"],
  'serveur-schema-client': ['api/_lib/ia-en-ligne.js', "  if (sorte === 'prix') schema = SCHEMA_PRIX;", ''],
  'serveur-gratuit': ['api/_lib/ia-en-ligne.js', "  if (total < 1) return repondre(res, 403, { ok: false, raison: 'non-abonne'", "  if (total < 1 && d.consigne !== 'prix') return repondre(res, 403, { ok: false, raison: 'non-abonne'"],
  'ecran-sans-garde': ['src/enAttente/EnAttente.jsx', "    if (!publicationPermise(etatPrix()) && etatPrix().etat === 'demander') { setConfPrix(true); return ''; }", ''],
};

const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aiap-')); const entree = path.join(dir, 'e.js');
  const mod = (n, p) => `export * as ${n} from ${JSON.stringify(p)};`;
  fs.writeFileSync(entree, [mod('PI', path.join(SRC, 'publier/prixIA.js')), mod('PE', path.join(SRC, 'ebay/publierIa/prix.js')),
    mod('SV', path.join(R, 'api/_lib/ia-en-ligne.js')), mod('PL', path.join(R, 'api/_lib/plan-regle.js'))].join('\n'));
  const out = path.join(dir, 'b.cjs'); const m = mutation ? MUTATIONS[mutation] : null;
  if (m && !fs.readFileSync(path.join(R, m[0]), 'utf8').includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
  await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent', nodePaths: [NM],
    plugins: [{ name: 'm', setup(b) {
      if (m) b.onLoad({ filter: /\.jsx?$/ }, (a) => (a.path === path.join(R, m[0]) ? { contents: fs.readFileSync(a.path, 'utf8').replace(m[1], m[2]), loader: 'js' } : undefined));
    } }] });
  const X = require(out); fs.rmSync(dir, { recursive: true, force: true });
  const ecran = (f) => { const t = fs.readFileSync(path.join(R, f), 'utf8'); return m && m[0] === f ? t.replace(m[1], m[2]) : t; };
  return { ...X, ecran };
}

const T0 = Date.UTC(2026, 11, 24);
const J = 86400000;
const ventesNike = (n, prix0 = 60) => Array.from({ length: n }, (_, i) => ({ prix: prix0 + (i % 6) * 3, ts: T0 - (i + 1) * 5 * J, marque: 'Nike', titre: 'Nike Dunk Low Retro gris ' + i, etat: 'Très bon état', taille: '42', jours: 4 + (i % 5), numero: String(100 + i) }));
const ART = { marque: 'Nike', modele: 'Dunk Low Retro', titre: 'Nike Dunk Low Retro', taille: '42', etat: 'Très bon état', categorie: 'Hommes > Chaussures > Baskets' };

function fauxRes() { const r = { code: 0, corps: null, setHeader() {}, status(c) { r.code = c; return r; }, json(o) { r.corps = o; return r; } }; return r; }

async function passe(mutation) {
  let X;
  try { X = await charger(mutation); } catch (e) { if (!mutation) console.log('  ❌ chargement impossible : ' + String(e.message || e).slice(0, 300)); return 1; }
  const { PI, PE, SV, PL, ecran } = X;
  let rouges = 0; const dit = (ok, msg, d) => { if (!ok) rouges++; if (!mutation) console.log(`${ok ? '  ✅' : '  ❌'} ${msg}${ok || d === undefined ? '' : '\n       ' + JSON.stringify(d).slice(0, 400)}`); };
  const essai = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — exception : ' + String(e && e.message || e).slice(0, 200)); } };

  // ── P1 LA CONFIRMATION ──
  await essai('P1', async () => {
    const c0 = PI.confirmationPrix({ prixActuel: '68', touche: false, oui: null, source: 'ia' });
    const c1 = PI.confirmationPrix({ prixActuel: '68', touche: false, oui: '68', source: 'ia' });
    const c2 = PI.confirmationPrix({ prixActuel: '75', touche: false, oui: '68', source: 'ia' });
    const c3 = PI.confirmationPrix({ prixActuel: '68', touche: false, oui: null, poseSeul: true, source: 'ia' });
    const c4 = PI.confirmationPrix({ prixActuel: '68', touche: true, oui: null, source: 'ia' });
    const c5 = PI.confirmationPrix({ prixActuel: '', touche: false });
    dit(c0.etat === 'demander' && !PI.publicationPermise(c0), 'P1 un prix proposé par l’IA, pas confirmé ⇒ « Publier à ce prix ? » : publication REFUSÉE', c0);
    dit(c1.etat === 'accorde' && PI.publicationPermise(c1) && c2.etat === 'demander' && !PI.publicationPermise(c2), 'P1 « Publier » vaut pour CE prix (68 €) ; le prix changé à 75 € redemande', { c1, c2 });
    dit(c3.etat === 'demander' && !PI.publicationPermise(c3), 'P1 une estimation de l’IA n’est JAMAIS posée seule, même « Valider le prix » éteint', c3);
    dit(c4.etat === 'sien' && PI.publicationPermise(c4) && c5.etat === 'sansPrix' && !PI.publicationPermise(c5), 'P1 SON prix tapé ⇒ aucune 2e confirmation (§2.10) ; sans prix, rien n’est publié', { c4, c5 });
    const est = { prix: 70, min: 62, max: 75, confiance: 'moyenne', raison: 'ok', n: 6 };
    const pe = PE.prixProposeEbay({ article: ART, ventes: [], prixMiniC: null, estimation: est });
    const q = PE.questionPrixEbay({ prix: '70', plancherC: null, oui: null, touche: false, propose: pe, validerPrix: false });
    const qo = PE.questionPrixEbay({ prix: '70', plancherC: null, oui: '70', touche: false, propose: pe, validerPrix: false });
    dit(pe && pe.source === 'ia' && pe.prix === 70 && q.etat === 'aDemander' && PE.prixBloquePublication(q) && !PE.prixBloquePublication(qo), 'P1 eBay : l’estimation proposée, la publication BLOQUÉE sans son « oui » (même « Valider le prix » éteint), ouverte après', { pe, q: q.etat, qo: qo.etat });
  });

  // ── P2 RIEN D'INVENTÉ ──
  await essai('P2', async () => {
    const nuls = [null, {}, { prix: 0, min: 0, max: 0, confiance: 'forte', raison: 'pas sûr' }, { prix: 'beaucoup' }, { prix: -5 }, { prix: 99999 }].map((o) => PI.validerPrixIA(o, { nComparables: 5 }));
    dit(nuls.every((x) => x === null), 'P2 réponse illisible, « 0 » (pas sûr), négative ou démesurée ⇒ AUCUNE proposition (null, jamais 0 €)', nuls);
    let appels = 0;
    const refus = await PI.estimerPrixIA({ article: ART, ventes: ventesNike(6), demander: async () => { appels++; throw new Error('quota'); }, maintenant: T0 });
    const vide = await PI.estimerPrixIA({ article: ART, ventes: ventesNike(6), demander: async () => { appels++; return 'pas du json'; }, maintenant: T0 });
    dit(refus.estimation === null && vide.estimation === null && appels === 2, 'P2 un refus (quota, panne) ou une réponse pas JSON ⇒ pas su : le champ reste vide', { refus: refus.estimation, vide: vide.estimation });
    const sansDemande = await PI.estimerPrixIA({ article: ART, ventes: ventesNike(6), maintenant: T0 });
    dit(sansDemande.estimation === null && sansDemande.stats && sansDemande.stats.n === 6, 'P2 sans IA permise : aucune estimation ; le calcul en code reste (pour la règle de SES ventes)', sansDemande);
    const forte = await PI.estimerPrixIA({ article: ART, ventes: [], annonces: [], demander: async () => JSON.stringify({ prix: 70, min: 60, max: 80, confiance: 'forte', raison: 'Modèle recherché, bon état.' }), maintenant: T0 });
    dit(forte.estimation && forte.estimation.confiance === 'faible' && forte.comparables === 0, 'P2 aucun comparable ⇒ confiance « faible », FORCÉE (l’IA disait « forte ») — et dite', forte.estimation);
    const panneLoad = PI.annoncesPourPrix(() => { throw new Error('lecture'); });
    const c = PI.comparablesPrixIA(ART, null, panneLoad, T0);
    dit(Array.isArray(panneLoad) && panneLoad.length === 0 && c.l.length === 0 && PI.statsComparables(c.l) === null, 'P2 une lecture ratée ⇒ aucun comparable inventé, aucun calcul (null, jamais 0)', { panneLoad, c });
    const avec = await PI.estimerPrixIA({ article: ART, ventes: ventesNike(6), demander: async () => JSON.stringify({ prix: 68, min: 62, max: 75, confiance: 'forte', raison: 'Six ventes proches, parties vite.' }), maintenant: T0 });
    dit(avec.estimation && avec.estimation.confiance === 'forte' && avec.estimation.prix === 70 && avec.estimation.source === 'ia' && avec.estimation.autonome === false,
      'P2 avec 6 ventes comparables : la proposition de l’IA (68 € arrondi à 70 €), confiance gardée, « à vérifier », jamais autonome', avec.estimation);
  });

  // ── P3 LE PLANCHER ──
  await essai('P3', async () => {
    let mal = [];
    for (let i = 0; i < 400; i++) {
      const pl = 5 + ((i * 37) % 300) + ((i % 3) * 0.5), p = 1 + ((i * 53) % 400);
      const e = PI.validerPrixIA({ prix: p, min: Math.max(1, p - 10), max: p + 10, confiance: 'moyenne', raison: 'x' }, { plancher: pl, nComparables: 4 });
      if (!e || e.prix < pl || e.min < pl || e.max < e.prix) mal.push({ pl, p, e });
    }
    dit(!mal.length, 'P3 400 tirages : jamais un prix ni un bas de fourchette sous SON prix minimum', mal.slice(0, 3));
    const e = await PI.estimerPrixIA({ article: ART, ventes: ventesNike(6), prixMini: 85, demander: async () => JSON.stringify({ prix: 68, min: 62, max: 75, confiance: 'forte', raison: 'r' }), maintenant: T0 });
    const pe = PE.prixProposeEbay({ article: ART, prixMiniC: 8500, estimation: { prix: 68, min: 62, max: 75, confiance: 'forte', raison: 'r', n: 6 } });
    dit(e.estimation && e.estimation.prix >= 85 && e.estimation.plancher === 85 && pe && pe.prix >= 85, 'P3 l’IA dit 68 €, son prix minimum est 85 € ⇒ proposé 85 € (Créer une annonce ET eBay)', { e: e.estimation, pe });
  });

  // ── P4 LA RAISON ──
  await essai('P4', async () => {
    const longue = 'Voici une raison beaucoup trop longue pour tenir sur une ligne, avec des mots en trop, encore et encore, https://exemple.test/lien pour finir.';
    const e = PI.validerPrixIA({ prix: 68, min: 62, max: 75, confiance: 'moyenne', raison: longue }, { nComparables: 4 });
    dit(e && e.raison.split(' ').length <= 15 && !/https?:/.test(e.raison) && e.raison.length > 0, 'P4 la raison : 15 mots au plus, une ligne, sans lien', e && e.raison);
    const c = PI.comparablesPrixIA(ART, ventesNike(6), [], T0); const s = PI.statsComparables(c.l);
    const t = PI.textePrixIA(ART, c, s);
    dit(s && s.n === 6 && s.nVentes === 6 && s.joursMoyen != null && t.includes(`médiane ${s.mediane} €`) && t.includes(`${s.min}–${s.max} €`) && t.includes(`${s.joursMoyen} j en moyenne`),
      'P4 le calcul (n ventes, médiane, fourchette 25e–75e centile, délai moyen) est fait EN CODE et c’est lui que lit l’IA', { s, t });
    const src = sansCommentaires(ecran('src/enAttente/QuestionPrix.jsx'));
    dit(/tr\('na\.cp\.ventes', \{ n: s\.n, min: s\.min, max: s\.max \}\)/.test(src) && /tr\('na\.cp\.jours', \{ j: s\.joursMoyen \}\)/.test(src) && /tr\('na\.cp\.sansComparable'\)/.test(src),
      'P4 la phrase affichée (« d’après tes 6 ventes proches (62–75 €), vendues en 9 jours en moyenne ») sort des MÊMES nombres ; sans comparable : « Pas assez de ventes comparables »');
  });

  // ── P5 LA DEMANDE BORNÉE, LE CACHE ──
  await essai('P5', async () => {
    const adidas = Array.from({ length: 10 }, (_, i) => ({ prix: 200, ts: T0 - J, marque: 'Adidas', titre: 'Adidas Samba ' + i, etat: 'Neuf', taille: '42' }));
    const c = PI.comparablesPrixIA(ART, [...ventesNike(60), ...adidas], ventesNike(20).map((v) => ({ ...v, publieAt: new Date(v.ts).toISOString() })), T0);
    const t = PI.textePrixIA(ART, c, PI.statsComparables(c.l));
    const lignes = t.split('\n').filter((l) => l.startsWith('- '));
    dit(c.l.length <= PI.PRIX_IA_LIGNES && lignes.length <= 8 && t.length <= PI.PRIX_IA_CARACTERES && t.length <= 1400 && !/Adidas|200 €/.test(t), 'P5 60 ventes + 20 annonces + 10 d’une AUTRE marque ⇒ au plus 8 lignes, ≤ 1 400 caractères, aucune autre marque', { n: c.l.length, long: t.length });
    const puma = PI.comparablesPrixIA({ marque: 'Puma', titre: 'Puma basket', etat: 'Bon état' }, adidas, [], T0);
    dit(puma.l.length === 0 && puma.niveau === null, 'P5 un article d’une marque sans comparable : AUCUNE vente d’une autre marque n’est prise (rien plutôt qu’un faux)', puma);
    let vu = null, appels = 0; let cache = null;
    const demander = async (d) => { appels++; vu = d; return JSON.stringify({ prix: 68, min: 62, max: 75, confiance: 'forte', raison: 'r' }); };
    const a = await PI.estimerPrixIA({ article: ART, ventes: ventesNike(6), demander, cache, ecrireCache: (x) => { cache = x; }, maintenant: T0 });
    const b = await PI.estimerPrixIA({ article: ART, ventes: ventesNike(6), demander, cache, ecrireCache: (x) => { cache = x; }, maintenant: T0 + 3600000 });
    dit(appels === 1 && b.depuisCache === true && b.estimation && b.estimation.prix === a.estimation.prix, 'P5 la même entrée ⇒ le cache : aucun 2e appel', { appels, b: b.depuisCache });
    dit(vu && typeof vu.texte === 'string' && vu.schema && vu.schema.required.join(',') === 'prix,min,max,confiance,raison' && !('images' in vu), 'P5 la demande : un texte compact + le schéma { prix, min, max, confiance, raison } ; aucune photo', vu && Object.keys(vu));
  });

  // ── S LE SERVEUR ──
  await essai('S', async () => {
    const texte = PI.textePrixIA(ART, PI.comparablesPrixIA(ART, ventesNike(6), [], T0), null);
    const d = SV.lireDemande({ sorte: 'prix', article: 'brouillon:abcdefgh12', generation: 'gen12345', texte, schema: PI.SCHEMA_PRIX_IA });
    dit(!d.erreur && d.sorte === 'annonce' && d.consigne === 'prix' && d.sortieMax === PL.IA_BORNES.sortiePrix && d.sortieMax <= 200 && d.images.length === 0,
      'S la sorte « prix » comptée comme une ANNONCE, sortie plafonnée à ' + (d && d.sortieMax) + ' jetons (≤ 200), aucune photo', d.erreur || { sorte: d.sorte, sortieMax: d.sortieMax });
    const img = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString('base64');
    const refus = [
      SV.lireDemande({ sorte: 'prix', article: 'brouillon:abcdefgh12', generation: 'gen12345', texte, images: [img] }),
      SV.lireDemande({ sorte: 'prix', article: 'brouillon:abcdefgh12', generation: 'gen12345', texte, contexte: 'toutes mes ventes…' }),
      SV.lireDemande({ sorte: 'prix', article: 'brouillon:abcdefgh12', generation: 'gen12345', texte: 'x'.repeat(5000) }),
    ];
    dit(refus.every((r) => r && r.erreur), 'S une photo, un contexte, ou un texte de 5 000 caractères pour le prix ⇒ refusé (peu de jetons)', refus);
    // (24 déc., revue sécurité) Le schéma de sortie du prix est CELUI DU SERVEUR : un schéma gonflé (12 000 caractères) ou autre
    // venu du navigateur n'entre jamais dans la demande (jetons, forme de la réponse).
    const gros = { type: 'object', properties: Object.fromEntries(Array.from({ length: 120 }, (_, k) => ['champ' + k, { type: 'string', description: 'x'.repeat(60) }])) };
    const dg = SV.lireDemande({ sorte: 'prix', article: 'brouillon:abcdefgh12', generation: 'gen12345', texte, schema: gros });
    const ds = SV.lireDemande({ sorte: 'prix', article: 'brouillon:abcdefgh12', generation: 'gen12345', texte });
    const egal = (x) => !!x && !x.erreur && JSON.stringify(x.schema) === JSON.stringify(PI.SCHEMA_PRIX_IA);
    dit((dg.erreur || egal(dg)) && egal(ds) && egal(d), 'S le schéma du prix est celui du serveur (gonflé ⇒ ignoré ou refusé ; absent ⇒ celui du serveur, identique à SCHEMA_PRIX_IA)', { dg: dg.erreur || JSON.stringify(dg.schema).length, ds: ds.erreur || (ds.schema ? 'schema' : null) });
    dit(PL.IA_DEMANDES_PAR_GENERATION.prix === 1, 'S une seule demande de prix par génération', PL.IA_DEMANDES_PAR_GENERATION);
    const OWNER = '11111111-1111-1111-1111-111111111111';
    const planOffert = Object.keys(PL.IA_EN_LIGNE).find((k) => PL.IA_EN_LIGNE[k] && PL.IA_EN_LIGNE[k].offertes === true);
    const route = async (plan) => {
      const vus = []; let pris = 0;
      const deps = {
        utilisateurDe: async () => ({ id: OWNER }), cle: 'cle-du-banc', palier: 'payant', modele: SV.MODELE_DEFAUT,
        verdictsBanc: async () => ({ [SV.MODELE_DEFAUT]: { pret: true, reel: true, complet: true, consignes: SV.EMPREINTE_CONSIGNES } }),
        proprietaire: async () => '22222222-2222-2222-2222-222222222222',
        lireAbonnement: async () => (plan ? { plan, statut: 'active', fin_periode: new Date(Date.now() + 10 * J).toISOString() } : null),
        lireCompteurs: async () => ({ annonce: 0, reponse: 0 }), articleConnu: async () => true,
        rpc: async (nom, p) => { if (nom === 'vrm_ia_prendre') { pris++; vus.push({ prendre: p }); return { ok: true, data: { ok: true, credit: true, utilise: 1 } }; } return { ok: true, data: true }; },
        fournisseur: async (x) => { vus.push({ fournisseur: { sortieMax: x.sortieMax, images: x.images.length, systeme: x.systeme } }); return { ok: true, texte: JSON.stringify({ prix: 68, min: 62, max: 75, confiance: 'forte', raison: 'r' }), usage: null }; },
      };
      const res = fauxRes();
      await SV.routeIaEnLigne({ method: 'POST', headers: { authorization: 'Bearer x' } }, res, { action: 'demande', sorte: 'prix', article: 'brouillon:abcdefgh12', generation: 'gen' + Math.random().toString(36).slice(2, 10), texte, schema: PI.SCHEMA_PRIX_IA }, deps);
      return { code: res.code, corps: res.corps, pris, four: vus.filter((v) => v.fournisseur).map((v) => v.fournisseur), prendre: vus.filter((v) => v.prendre).map((v) => v.prendre) };
    };
    const sans = await route(null), pro = await route('pro'), off = planOffert ? await route(planOffert) : null;
    dit(sans.code === 403 && sans.four.length === 0 && sans.pris === 0, 'S sans abonnement : 403, AUCUN appel au fournisseur, aucun crédit pris', { code: sans.code, four: sans.four.length });
    dit(pro.code === 200 && pro.four.length === 1 && pro.four[0].sortieMax === PL.IA_BORNES.sortiePrix && pro.four[0].images === 0 && pro.four[0].systeme === SV.IA_CONSIGNES.prix && pro.prendre[0].p_sorte === 'annonce' && pro.prendre[0].p_demandes_max === 1,
      'S 19,99 € : un appel, sortie plafonnée, aucune photo, la consigne du SERVEUR, compté en annonce, 1 demande par génération', { code: pro.code, four: pro.four, p: pro.prendre[0] && { s: pro.prendre[0].p_sorte, d: pro.prendre[0].p_demandes_max } });
    dit(!planOffert || (off.code === 200 && off.prendre[0] && off.prendre[0].p_sorte === 'annonce'), `S 9,99 € (${planOffert || '—'}) : l’estimation compte dans les annonces OFFERTES (même compteur, même porte \`iaOfferte\`)`, off && { code: off.code });
  });

  // ── E L'ÉCRAN ──
  await essai('E', async () => {
    const ea = sansCommentaires(ecran('src/enAttente/EnAttente.jsx'));
    const iRes = ea.indexOf('const reserver = async () => {');
    const corpsRes = iRes >= 0 ? ea.slice(iRes, iRes + 900) : '';
    const iGarde = corpsRes.indexOf("if (!publicationPermise(etatPrix()) && etatPrix().etat === 'demander') { setConfPrix(true); return ''; }");
    const iCree = corpsRes.indexOf('M.creerArticleEnAttente'); const iTrt = corpsRes.indexOf('traiter()');
    dit(iRes >= 0 && iGarde > 0 && (iTrt < 0 || iGarde < iTrt), 'E « Créer » (et « Publier tout seul », qui passe par lui) : la garde de confirmation AVANT toute création', { iGarde, iTrt, iCree });
    dit(/<ConfirmerPrix ouverte=\{confPrix && ouverte\}[^>]*onPublier=\{publierAuPrix\}[^>]*onChanger=\{changerPrixFeuille\}/.test(ea) && /if \(d\.geste === 'prix'\) \{ allerA\('ou'\); setConfPrix\(true\); \}/.test(ea),
      'E la feuille « Publier à ce prix ? » est rendue, deux gestes (Publier, Changer le prix) ; « Publier tout seul » sans accord l’ouvre');
    const qp = sansCommentaires(ecran('src/enAttente/QuestionPrix.jsx'));
    dit(/data-na-cp-publier/.test(qp) && /data-na-cp-changer/.test(qp) && /tr\('na\.cp\.titre'\)/.test(qp) && /tr\('na\.cp\.faible'\)/.test(qp), 'E la feuille : « Publier », « Changer le prix », le titre et « Confiance faible » par tr()');
    const lect = sansCommentaires(ecran('src/publier/prixIALecture.js')) + sansCommentaires(ecran('src/publier/prixIA.js'));
    dit(!/vinted\.fr|ebay\.com|browse|catalog\/items|\/api\/v2\/|chrome\.runtime|postMessage/i.test(lect) && /sorte: 'prix'/.test(lect), 'E le prix : aucune requête vers Vinted ni eBay, ni par l’extension — seule la sorte « prix » de l’IA');
    const langues = ['fr', 'en', 'es', 'it', 'de'].map((l) => fs.readFileSync(path.join(SRC, 'i18n', 'langues', l, 'enAttente.js'), 'utf8'));
    const cles = ['na.cp.titre', 'na.cp.prix', 'na.cp.publier', 'na.cp.changer', 'na.cp.fourchette', 'na.cp.faible', 'na.cp.ventes', 'na.cp.jours', 'na.cp.sansComparable', 'na.cp.pourquoi'];
    const manque = []; langues.forEach((t, i) => cles.forEach((k) => { if (!t.includes(JSON.stringify(k) + ':')) manque.push(['fr', 'en', 'es', 'it', 'de'][i] + ':' + k); }));
    dit(!manque.length && !/paire/i.test(langues[0].slice(langues[0].indexOf('"na.cp.titre"'))), 'E les textes en 5 langues, « article » jamais « paire »', manque);
  });
  return rouges;
}

(async () => {
  if (!PROUVE) {
    const r = await passe(null);
    console.log(r ? `\n❌ ${r} rouge(s)` : '\n✅ le prix choisi par l’IA : proposé, fondé, confirmé avant publication');
    process.exit(r ? 1 : 0);
  }
  let echec = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let r; try { r = await passe(m); } catch (_) { r = 1; }
    console.log(r ? `  ✅ ${m} : ${r} rouge(s)` : `  ❌ ${m} : passe (l’audit ne le voit pas)`);
    if (!r) echec++;
  }
  console.log(echec ? '\n❌ l’audit ne sait pas échouer' : '\n✅ l’audit sait échouer (chaque mutation rougit)');
  process.exit(echec ? 1 : 0);
})();
