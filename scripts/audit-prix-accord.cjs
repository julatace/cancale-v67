// ═══════════════════════════════════════════════════════════
//  AUDIT — « TU ES D'ACCORD AVEC CE PRIX ? » ET « NE PLUS TE DEMANDER ? » (23 déc. 2026, lot article-pilote — décisions de Julien)
//  EXÉCUTE src/publier/prixAccord.js, src/publier/reglagesPublier.js et src/publier/publierSeul.js (bundlés par esbuild).
//   A1 « Valider le prix » ALLUMÉ par défaut (ligne absente, forme fausse) ; éteint seulement par un `false` écrit ;
//   A2 11 accords d'affilée ⇒ pas de proposition ; le 12e ⇒ « Ne plus te demander ? » ; un prix changé remet à zéro ;
//      « Continuer à demander » remet à zéro (pas de nouvelle proposition avant 12 nouveaux accords) ; éteint ⇒ jamais proposé ;
//   A3 éteint, le prix proposé est posé seul seulement s'il est SÛR (ventes ou marge, pas « à vérifier ») et au-dessus de SON
//      plancher (prix minimum) ; sous le plancher ou une estimation ⇒ la question est GARDÉE (jamais l'achat + 10 %) ;
//   A4 « Publier tout seul » : rien ne part sans SON « Oui » sur CE prix (sauf « Valider le prix » éteint et A3 tenu) ;
//   A5 le journal garde « prix posé par VRM » (geste 'prix', drapeau prixSeul).
//  `--prouve` : chaque mutation DOIT rougir l'audit.
// ═══════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = {
  'seuil-11': ['src/publier/prixAccord.js', 'export const SEUIL_ACCORDS = 12;', 'export const SEUIL_ACCORDS = 11;'],
  'change-compte': ['src/publier/prixAccord.js', '  return memePrix(propose, final) ? Math.min(a + 1, 1000) : 0;', '  return Math.min(a + 1, 1000);'],
  'propose-eteint': ['src/publier/prixAccord.js', '  return validerPrix !== false && Number.isInteger(accords) && accords >= SEUIL_ACCORDS;', '  return Number.isInteger(accords) && accords >= SEUIL_ACCORDS;'],
  'sous-plancher': ['src/publier/prixAccord.js', '  if (pl != null && n(prix.prix) < pl) return false;', ''],
  'estimation-posee': ['src/publier/prixAccord.js', "  if (!prix || n(prix.prix) == null || !SOURCES_AUTONOMES.includes(prix.source) || prix.aVerifier === true) return false;\n  const pl", '  if (!prix || n(prix.prix) == null) return false;\n  const pl'],
  'valider-defaut-eteint': ['src/publier/reglagesPublier.js', 'validerPrix: o.validerPrix !== false,', 'validerPrix: o.validerPrix === true,'],
  'refus-garde': ['src/publier/reglagesPublier.js', "  else if (quoi === 'validerPrix') { R.validerPrix = valeur !== false; R.accords = 0; }", "  else if (quoi === 'validerPrix') { R.validerPrix = valeur !== false; }"],
  'journal-perd-prix': ['src/publier/publierSeul.js', "...(entree && entree.prixSeul === true ? { prixSeul: true } : {}), ", ''],
  'ebay-sans-proposition': ['src/ebay/publierIa/prix.js', '    return pd && pd.prix != null && Number(pd.prix) > 0 ? pd : null;', '    return null;'],
  'ebay-sans-question': ['src/ebay/publierIa/prix.js', "  return { etat: 'aDemander', prixC,", "  return { etat: 'accorde', prixC,"],
  'ebay-seul-sous-plancher': ['src/ebay/publierIa/prix.js', "  if (pl != null && prixC < pl) return { etat: 'sousPlancher', prixC, plancherC: pl };\n", ''],
  'ebay-pas-bloque': ['src/ebay/publierIa/prix.js', "(q.etat === 'aDemander' || q.etat === 'sousPlancher')", "(false)"],
  'oui-ignore': ['src/publier/publierSeul.js', "  return { geste: 'prix', champ: 'prix', raison:", "  return { geste: 'publier', champ: 'prix', raison:"],
};

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apa-')); const entree = path.join(dir, 'e.js');
  const mod = (n, p) => `export * as ${n} from ${JSON.stringify(path.join(SRC, p))};`;
  fs.writeFileSync(entree, [mod('PA', 'publier/prixAccord.js'), mod('RP', 'publier/reglagesPublier.js'), mod('PS', 'publier/publierSeul.js'), mod('PE', 'ebay/publierIa/prix.js')].join('\n'));
  const out = path.join(dir, 'b.cjs'); const m = mutation ? MUTATIONS[mutation] : null;
  if (m && !fs.readFileSync(path.join(R, m[0]), 'utf8').includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
  await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent',
    plugins: [{ name: 'm', setup(b) {
      if (m) b.onLoad({ filter: /\.js$/ }, (a) => (a.path === path.join(R, m[0]) ? { contents: fs.readFileSync(a.path, 'utf8').replace(m[1], m[2]), loader: 'js' } : undefined));
    } }] });
  const X = require(out); fs.rmSync(dir, { recursive: true, force: true }); return X;
}

async function passe(mutation) {
  const { PA, RP, PS, PE } = await charger(mutation);
  let rouges = 0; const dit = (ok, msg, d) => { if (!ok) rouges++; if (!mutation) console.log(`${ok ? '  ✅' : '  ❌'} ${msg}${ok || d === undefined ? '' : '\n       ' + JSON.stringify(d).slice(0, 400)}`); };

  // A1
  const R0 = RP.lireReglagesPublier(null), Rx = RP.lireReglagesPublier({ validerPrix: 'non', accords: -3 });
  const Roff = RP.changerReglagePublier(null, 'validerPrix', false), Ron = RP.changerReglagePublier(Roff, 'validerPrix', true);
  dit(R0.validerPrix === true && Rx.validerPrix === true && R0.accords === 0 && Rx.accords === 0 && Roff.validerPrix === false && Ron.validerPrix === true,
    'A1 « Valider le prix » allumé par défaut (forme fausse comprise) ; éteint seulement par SON toucher, rallumable', { R0, Rx, Roff });

  // A2 : le compteur, joué comme l'écran (une réponse = noterAccordPrix + écriture de la ligne)
  const jouer = (R, propose, final) => RP.changerReglagePublier(R, 'accords', PA.noterAccordPrix(R.accords, { propose, final }));
  let L = RP.lireReglagesPublier(null);
  for (let i = 0; i < 11; i++) L = jouer(L, 45, '45');
  const a11 = PA.proposerNePlusDemander(L);
  L = jouer(L, 45, '45,00');
  const a12 = PA.proposerNePlusDemander(L);
  dit(!a11 && a12 && L.accords === 12, 'A2 11 accords d’affilée ⇒ pas de question ; le 12e ⇒ « Ne plus te demander ? »', { a11, a12, n: L.accords });
  let C = RP.lireReglagesPublier(null); for (let i = 0; i < 11; i++) C = jouer(C, 45, '45');
  C = jouer(C, 45, '49'); const apresChange = C.accords; for (let i = 0; i < 11; i++) C = jouer(C, 30, '30');
  dit(apresChange === 0 && !PA.proposerNePlusDemander(C) && PA.proposerNePlusDemander(jouer(C, 30, '30')), 'A2 un prix CHANGÉ remet à zéro (12 nouveaux accords avant la question)', { apresChange, n: C.accords });
  const Ref = RP.changerReglagePublier(L, 'accords', 0); let Rf = Ref; for (let i = 0; i < 11; i++) Rf = jouer(Rf, 45, '45');
  dit(Ref.accords === 0 && Ref.validerPrix === true && !PA.proposerNePlusDemander(Rf), 'A2 « Continuer à demander » : zéro, pas de proposition avant 12 nouveaux accords', { n: Rf.accords });
  const Ok = RP.changerReglagePublier(L, 'validerPrix', false); let Ok2 = Ok; for (let i = 0; i < 20; i++) Ok2 = jouer(Ok2, 45, '45');
  dit(Ok.validerPrix === false && Ok.accords === 0 && !PA.proposerNePlusDemander(Ok2), 'A2 « Oui, ne plus demander » éteint « Valider le prix » (compteur à zéro) ; éteint, jamais reproposé', Ok);

  // A3
  const sur = { prix: 50, source: 'ventes', aVerifier: false, plancher: null };
  const P = (x, o = {}) => PA.prixPoseSeulPermis({ validerPrix: false, prix: { ...sur, ...x }, ...o });
  dit(P({}, { plancher: 40 }) && P({ source: 'marge' }, { plancher: 50 }) && P({}) && !PA.prixPoseSeulPermis({ validerPrix: true, prix: sur, plancher: 40 }),
    'A3 éteint par lui + prix sûr, au-dessus de SON prix minimum (ou sans prix minimum) ⇒ posé seul ; allumé ⇒ jamais');
  dit(!P({}, { plancher: 55 }) && !P({ prix: 39.99 }, { plancher: 40 }) && !P({ source: 'ia' }, { plancher: 10 }) && !P({ aVerifier: true }, { plancher: 10 }) && !P({ source: 'ia' }),
    'A3 sous SON prix minimum, une estimation ou « à vérifier » ⇒ la question est GARDÉE');

  // A4
  const OK = PS.publierSeulDansOffre({ ok: true, plan: 'pro' });
  const D = (x) => PS.decisionPublierSeul({ offre: OK, allume: true, manque: [], doute: null, prix: sur, ...x });
  dit(D({}).geste === 'prix' && D({ prixOui: '50' }).geste === 'publier' && D({ prixOui: 50, prixActuel: '55' }).geste === 'prix' && D({ prixSeul: true }).geste === 'publier',
    'A4 « Publier tout seul » : sans SON « Oui » sur CE prix ⇒ la question, jamais publier (sauf « Valider le prix » éteint et A3)', { sans: D({}), oui: D({ prixOui: '50' }) });

  // A5
  const J = PS.noterJournalSeul([], { geste: 'prix', numero: '12', compte: '', champs: { prix: 'ventes' }, prixSeul: true });
  dit(J[0].geste === 'prix' && J[0].prixSeul === true && J[0].champs.prix === 'ventes', 'A5 le journal note « prix posé par VRM » (geste prix, prixSeul)', J);

  // A6 le branchement (lecture du code, commentaires retirés)
  const net = (p) => fs.readFileSync(path.join(R, p), 'utf8').replace(/\/\/[^\n]*/g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const EA = net('src/enAttente/EnAttente.jsx'), RG = net('src/publier/ReglagesPublier.jsx');
  dit(/proposerNePlusDemander\(R1\)/.test(EA) && /noterAccordPrix\(R0\.accords/.test(EA) && /changerReglagePublier\(R0, 'validerPrix', false\)/.test(EA) && /prixPar: 'vrm'/.test(EA) && /data-na-prix-par="vrm"/.test(EA),
    'A6 l’écran compte, propose, éteint sur SON oui, et la fiche porte « prix posé par VRM »');
  dit(/poser\('validerPrix', !!v\)/.test(RG), 'A6 Réglages → Mise en ligne : « Valider le prix » (réversible)');
  // A8 eBay : UN SEUL module de prix (le même `prixDepart`, la même question, le même « Ne plus te demander »).
  const vt = [45, 50, 55, 48, 52, 47, 51, 49].map((p, i) => ({ prix: p, marque: 'Nike', titre: 'Veste Nike', categorie: 'Veste', taille: 'M', etat: 'Très bon état', ts: Date.now() - (i + 1) * 864e5 }));
  const art = { marque: 'Nike', titre: 'Veste Nike', categorie: 'Veste', taille: 'M', etat: 'Très bon état' };
  const pdV = PE.prixProposeEbay({ article: art, ventes: vt }), pdM = PE.prixProposeEbay({ article: art, ventes: [], prixAchat: 20, marge: 2 });
  const pdRien = PE.prixProposeEbay({ article: art, ventes: [] });
  dit(!!(pdV && pdV.prix > 0 && pdV.source === 'ventes') && !!(pdM && pdM.prix > 0 && pdM.source === 'marge') && pdRien == null,
    'A8 eBay : VRM PROPOSE un prix (ses ventes, sinon sa marge), aucun sans base', { pdV, pdM, pdRien });
  const px = (pd) => String(pd ? pd.prix : '');
  if (!pdV) { dit(false, 'A8 eBay : sans prix proposé, rien à demander'); return rouges; }
  const qOn = PE.questionPrixEbay({ prix: px(pdV), propose: pdV, validerPrix: true });
  const qOff = PE.questionPrixEbay({ prix: px(pdV), propose: pdV, validerPrix: false });
  const qSous = PE.questionPrixEbay({ prix: px(pdV), propose: pdV, validerPrix: false, plancherC: Math.round(pdV.prix * 100) + 500 });
  const qOui = PE.questionPrixEbay({ prix: px(pdV), propose: pdV, validerPrix: true, oui: pdV.prix });
  const qSien = PE.questionPrixEbay({ prix: '61', propose: pdV, touche: true });
  dit(qOn.etat === 'aDemander' && PE.prixBloquePublication(qOn) && qOff.etat === 'poseSeul' && !PE.prixBloquePublication(qOff)
    && qSous.etat === 'sousPlancher' && PE.prixBloquePublication(qSous) && qOui.etat === 'accorde' && !PE.prixBloquePublication(qOui) && qSien.etat === 'sien',
    'A8 eBay : la question est posée (publication bloquée sans oui) ; « Valider le prix » éteint ⇒ posé seul ; jamais sous le prix minimum', { qOn, qOff, qSous, qOui, qSien });
  const ebj = fs.readFileSync(path.join(SRC, 'ecrans', 'Ebay.jsx'), 'utf8');
  dit(/if \(aides\.prixBloque\) \{ setRes\(/.test(ebj) && ebj.indexOf('if (aides.prixBloque)') < ebj.search(/action: 'publish', item: b\.item, confirme: true, (?:uuid: [^\n]*?, )?\.\.\.\(prog/),   // (24 déc., train 7) l'uuid d'envoi (idempotence) peut s'intercaler
    'A8 eBay : `publier` s’arrête sur un prix qui attend son oui, AVANT l’appel « publish »');

  // A7 les textes (5 langues) : jamais l'achat + 10 % comme plancher (retiré le 23 déc.), jamais « nos prix » (VRM ne dit pas « nous »).
  const cles = /^(na\.qp\.|pubr\.validerPrix|pubr\.seulPq)/; const fautes = [];
  for (const L of ['fr', 'en', 'es', 'it', 'de']) for (const f of ['enAttente.js', 'atelierVente.js']) {
    const t = fs.readFileSync(path.join(SRC, 'i18n', 'langues', L, f), 'utf8');
    for (const m of t.matchAll(/^\s*"([^"]+)":\s*(".*?"|\{.*?\}),?\s*$/gm)) if (cles.test(m[1]) && /\+\s*10\s*%|×\s*1[,.]1\b|\bnos prix\b|\bour prices\b/i.test(m[2])) fautes.push(L + ':' + m[1]);
  }
  dit(!fautes.length, 'A7 les textes du prix : jamais « achat + 10 % », jamais « nos prix »', fautes);
  return rouges;
}

(async () => {
  const r = await passe(null);
  if (PROUVE) {
    let manque = 0;
    for (const m of Object.keys(MUTATIONS)) { let x; try { x = await passe(m); } catch (e) { x = 'erreur : ' + e.message; } const ok = typeof x === 'number' && x > 0; if (!ok) manque++; console.log(`${ok ? '  ✅' : '  ❌'} mutation « ${m} » : ${ok ? x + ' rouge(s)' : 'NON attrapée (' + x + ')'}`); }
    console.log(manque ? `\n❌ --prouve : ${manque} mutation(s) non attrapée(s)` : '\n✅ --prouve : chaque mutation rougit');
    if (manque) process.exitCode = 1;
  }
  console.log(`\n${r ? '❌' : '✅'} audit-prix-accord : ${r ? r + ' rouge(s)' : 'tout est vert'}`);
  if (r) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
