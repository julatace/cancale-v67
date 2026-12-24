// ═══════════════════════════════════════════════════════════
//  AUDIT — « PUBLIER TOUT SEUL » ET LE PRIX PROPOSÉ (22 déc. 2026, 18 h — décision écrite de Julien : « je veux que l'IA
//  donne un prix cohérent pour poster un article… toute la publication peut être 100 % autonome »).
//  EXÉCUTE src/publier/publierSeul.js, src/publier/prixDepart.js, src/publier/reglagesPublier.js (bundlés par esbuild).
//   S1 le réglage est ÉTEINT par défaut (ligne absente, forme fausse, compte non coché) ;
//   S2 la porte de plan : Tout VRM (20 €) et Illimité (25 €) oui ; Gratuit, Extension 10 €, Solo, pas su ⇒ jamais ;
//   S3 la décision : tout rempli + prix de SES ventes ou de SA marge ⇒ « publier » ; un champ manque ⇒ brouillon, UN champ (le
//      premier dans l'ordre) ; un doute ⇒ brouillon ; une estimation de l'IA seule ⇒ brouillon « prix » (jamais publier) ;
//   S4 le prix n'est jamais sous le plancher (prix mini, sinon achat + 10 %), quelle que soit la règle ;
//   S5 le journal dit d'où vient chaque champ, jamais le moteur d'IA (ni « chrome » ni « en ligne ») ;
//   S6 le branchement : EnAttente décide APRÈS l'analyse, ne lance « Créer » que sur « publier » (état frais, une fois), la
//      file EXISTANTE (FinPublication `auto`), « Annuler » retire la tâche ; aucun nouveau geste côté extension.
//  `--prouve` : chaque mutation DOIT rougir l'audit.
// ═══════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = {
  'eteint-par-defaut': ['src/publier/publierSeul.js', "  return !!site && !!compte && l.includes(String(site) + ':' + String(compte));", "  return !!site && !!compte && (l.length === 0 || l.includes(String(site) + ':' + String(compte)));"],
  'reglage-defaut-allume': ['src/publier/reglagesPublier.js', "  const seul = [...new Set((Array.isArray(o.seul) ? o.seul : [])", "  const seul = [...new Set((Array.isArray(o.seul) ? o.seul : ['vinted:1'])"],
  'publier-a-10': ['src/publier/publierSeul.js', '  return iaPermise(plan) ? Object.freeze({ ok: true, raison: null })', "  return plan !== 'gratuit' ? Object.freeze({ ok: true, raison: null })"],
  'champ-manquant': ['src/publier/publierSeul.js', "  if (premier) return { geste: 'brouillon', champ: premier, raison: 'champ' };", ''],
  'estimation-seule': ['src/publier/publierSeul.js', "  if (prixSeul === true && prix && SOURCES_AUTONOMES.includes(prix.source) && ouiVautPour(prix.prix, actuel))", '  if (prixSeul === true && prix && ouiVautPour(prix.prix, actuel))'],
  'sans-oui': ['src/publier/publierSeul.js', "  return { geste: 'prix', champ: 'prix', raison:", "  return { geste: 'publier', champ: 'prix', raison:"],
  'oui-perime': ['src/publier/publierSeul.js', '  if (ouiVautPour(prixOui, actuel)) return', '  if (prixOui != null) return'],
  'sous-plancher': ['src/publier/prixDepart.js', '  const auPlancher = (p) => (plancher != null && p < plancher ? arrondiHaut(plancher) : p);', '  const auPlancher = (p) => p;'],
  'plancher-sans-mini': ['src/publier/prixDepart.js', '  const pm = num(prixMini); if (pm != null && pm > 0) return Math.round(pm * 100) / 100;', ''],
  'doute-tranche': ['src/publier/publierSeul.js', "  if (doute) return { geste: 'brouillon',", "  if (false) return { geste: 'brouillon',"],
  'journal-moteur': ['src/publier/publierSeul.js', "export const PROVENANCES = Object.freeze(['lu', 'saisi', 'regles', 'ventes', 'marge']);", "export const PROVENANCES = Object.freeze(['lu', 'saisi', 'regles', 'ventes', 'marge', 'chrome', 'en-ligne']);"],
  'creer-sans-decision': ['src/enAttente/EnAttente.jsx', "          if (d.geste === 'publier') { refPrixSeul.current = d.raison === 'prix-seul' || (d.raison === 'oui' && refPrixSeul.current === true); allerA('ou'); setSeulGo(true); }", "          { refPrixSeul.current = d.raison === 'prix-seul' || (d.raison === 'oui' && refPrixSeul.current === true); allerA('ou'); setSeulGo(true); }"],
};

let MUT = null;
const lire = (p) => { const s = fs.readFileSync(path.join(R, p), 'utf8'); return MUT && MUT[0] === p ? s.replace(MUT[1], MUT[2]) : s; };

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aps-')); const entree = path.join(dir, 'e.js');
  const mod = (n, p) => `export * as ${n} from ${JSON.stringify(path.join(SRC, p))};`;
  fs.writeFileSync(entree, [mod('PS', 'publier/publierSeul.js'), mod('PD', 'publier/prixDepart.js'), mod('RP', 'publier/reglagesPublier.js')].join('\n'));
  const out = path.join(dir, 'b.cjs'); const m = mutation ? MUTATIONS[mutation] : null; MUT = m;
  if (m && !fs.readFileSync(path.join(R, m[0]), 'utf8').includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
  await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent',
    plugins: [{ name: 'm', setup(b) {
      if (m) b.onLoad({ filter: new RegExp(path.basename(m[0]).replace('.', '\\.') + '$') }, (a) => (a.path.endsWith(m[0].split('/').join(path.sep)) ? { contents: lire(m[0]), loader: 'js' } : undefined));
    } }] });
  const X = require(out); fs.rmSync(dir, { recursive: true, force: true }); return X;
}

async function passe(mutation) {
  const { PS, PD, RP } = await charger(mutation);
  let rouges = 0; const dit = (ok, msg, d) => { if (!ok) rouges++; if (!mutation) console.log(`${ok ? '  ✅' : '  ❌'} ${msg}${ok || d === undefined ? '' : '\n       ' + JSON.stringify(d).slice(0, 400)}`); };

  // S1 éteint par défaut
  const R0 = RP.lireReglagesPublier(null), R1 = RP.lireReglagesPublier({ seul: 'oui' });
  const Ron = RP.changerReglagePublier(null, 'seul', { site: 'vinted', compte: '123', actif: true });
  const Roff = RP.changerReglagePublier(Ron, 'seul', { site: 'vinted', compte: '123', actif: false });
  dit(!PS.publierSeulAllume(R0, 'vinted', '123') && !PS.publierSeulAllume(R1, 'vinted', '123') && R0.seul.length === 0 && PS.publierSeulAllume(Ron, 'vinted', '123') && !PS.publierSeulAllume(Ron, 'vinted', '456') && !PS.publierSeulAllume(Roff, 'vinted', '123'),
    'S1 « Publier tout seul » ÉTEINT par défaut, PAR COMPTE ; allumé seulement par SON toucher, éteint au retour', { R0, Ron, Roff });
  dit(R0.marge === 1.5 && RP.changerReglagePublier(null, 'marge', 2).marge === 2 && RP.changerReglagePublier(null, 'marge', 9).marge === 1.5, 'S1 SA marge cible : 1,5 par défaut, réglable (1,1 à 4)');

  // S2 la porte de plan
  const o = (plan, x = {}) => PS.publierSeulDansOffre({ ok: true, plan, ...x });
  dit(o('pro').ok && o('illimite').ok && !o('extension').ok && !o('gratuit').ok && o('solo').ok && o(null, { proprietaire: true }).ok && !PS.publierSeulDansOffre(null).ok && !PS.publierSeulDansOffre({ ok: false }).ok && !o(null, { obligatoire: true }).ok,
    'S2 porte de plan = iaPermise : 19,99 €, 24,99 €, ancien solo, propriétaire ; 9,99 €, gratuit, pas su ⇒ jamais', { ext: o('extension'), g: o('gratuit') });

  // S3 la décision
  const OK = o('pro');
  const pv = PD.prixDepart({ marque: 'Nike', titre: 'Nike Air Max 90' }, [1, 2, 3, 4, 5].map((i) => ({ prix: 40 + i, ts: 1e12 + i, marque: 'Nike', titre: 'Nike Air Max 90 ' + i })));
  const pm = PD.prixDepart({ marque: 'Nike' }, [], { prixAchat: 30 });
  const pe = PD.prixDepart({ marque: 'Nike' }, [], { estimationIA: 60 });
  const D = (x) => PS.decisionPublierSeul({ offre: OK, allume: true, manque: [], doute: null, prix: pv, ...x });
  // (23 déc., article-pilote) Rien ne part sans SON « Oui » sur CE prix : tout prêt sans oui ⇒ LA question ; un oui sur un autre
  // prix (il l'a changé depuis) ⇒ la question revient ; « Valider le prix » éteint + prix sûr ⇒ publié (raison « prix-seul »).
  dit(D({}).geste === 'prix' && D({ prix: pm }).geste === 'prix' && D({ prixOui: pv.prix }).geste === 'publier' && D({ prix: pm, prixOui: pm.prix }).geste === 'publier',
    'S3 tout rempli, prix de SES ventes ou de SA marge : sans « Oui » ⇒ la question ; avec SON « Oui » sur ce prix ⇒ publier', { v: D({}), oui: D({ prixOui: pv.prix }) });
  dit(D({ prixOui: pv.prix, prixActuel: pv.prix + 5 }).geste === 'prix' && D({ prixOui: pv.prix + 5, prixActuel: pv.prix + 5 }).geste === 'publier',
    'S3 un « Oui » vaut pour CE prix seulement : changé après ⇒ redemandé', D({ prixOui: pv.prix, prixActuel: pv.prix + 5 }));
  dit(D({ prixSeul: true }).geste === 'publier' && D({ prixSeul: true }).raison === 'prix-seul' && D({ prixSeul: true, prixActuel: pv.prix + 3 }).geste === 'prix',
    'S3 « Valider le prix » éteint par lui : le prix proposé sûr part seul (jamais un prix qu’il n’a pas vu changer)', D({ prixSeul: true }));
  const dm = D({ manque: ['prix', 'taille', 'colis'] });
  dit(dm.geste === 'brouillon' && dm.champ === 'taille', 'S3 un champ obligatoire manque ⇒ brouillon, UN seul champ demandé (le premier : la taille)', dm);
  const de = D({ prix: pe });
  dit(pe.source === 'ia' && de.geste === 'prix' && de.raison === 'prix-estime' && D({ prix: pe, prixSeul: true }).geste === 'prix' && D({ prix: pe, prixOui: pe.prix }).geste === 'publier',
    'S3 une estimation de l’IA SEULE ⇒ jamais publier sans SON « Oui » (même « Valider le prix » éteint) ; avec son oui ⇒ publier', de);
  dit(D({ doute: { type: 'etiquette', champ: 'marque' } }).geste === 'brouillon' && D({ prix: { prix: null, source: null } }).geste === 'brouillon', 'S3 un doute ou aucun prix ⇒ brouillon (jamais tranché seul)');
  dit(D({ allume: false }).geste === 'rien' && D({ offre: o('extension') }).geste === 'rien' && D({ offre: o('extension') }).raison === 'offre', 'S3 éteint ou à 10 € ⇒ rien ne change (aucune publication, aucun brouillon imposé)');

  // S4 le plancher
  const v5 = [20, 21, 22, 23, 24].map((p, i) => ({ prix: p, ts: 1e12 + i, marque: 'Nike', titre: 'Nike Air Max 90 ' + i }));
  const a1 = PD.prixDepart({ marque: 'Nike', titre: 'Nike Air Max 90' }, v5, { prixAchat: 40 });
  const a2 = PD.prixDepart({ marque: 'Nike', titre: 'Nike Air Max 90' }, v5, { prixMini: 50, prixAchat: 40 });
  const a3 = PD.prixDepart({ marque: 'Nike' }, [], { prixAchat: 40, marge: 1.1, prixMini: 60 });
  const a4 = PD.prixDepart({ marque: 'Nike' }, [], { estimationIA: 10, prixMini: 25 });
  dit(a1.prix < 44 && a2.prix >= 50 && a3.prix >= 60 && a4.prix >= 25, 'S4 jamais sous le plancher : prix mini (50, 60, 25), pour chaque règle ; (23 déc.) le prix d’achat seul n’en est plus un', [a1.prix, a2.prix, a3.prix, a4.prix]);

  // S5 le journal
  const prov = PS.provenances({ champs: { marque: 'Nike', taille: '42', prix: '45', titre: 'X' }, marques: { marque: 'sur', taille: 'verifier' }, saisis: new Set(['titre']), prixSource: 'ventes' });
  const J = PS.noterJournalSeul([], { geste: 'publier', numero: '12', compte: '123', champs: { ...prov, couleur: 'chrome', etat: 'en-ligne' } });
  dit(prov.marque === 'lu' && prov.taille === 'lu' && prov.titre === 'saisi' && prov.prix === 'ventes' && !('couleur' in J[0].champs) && !('etat' in J[0].champs) && !/chrome|en-ligne/i.test(JSON.stringify(J)),
    'S5 le journal dit d’où vient chaque champ (lu, saisi, ventes, marge) — jamais le moteur d’IA', J);

  // S6 le branchement (lecture du code, commentaires retirés)
  const net = (p) => lire(p).replace(/\/\/[^\n]*/g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const EA = net('src/enAttente/EnAttente.jsx'), FP = net('src/publier/FinPublication.jsx'), RG = net('src/publier/ReglagesPublier.jsx');
  dit(/decisionPublierSeul\(\{ offre: publierSeulDansOffre\(/.test(EA) && /if \(d\.geste === 'publier'\) \{ refPrixSeul\.current = d\.raison === 'prix-seul' \|\| \(d\.raison === 'oui' && refPrixSeul\.current === true\); allerA\('ou'\); setSeulGo\(true\); \}/.test(EA) && /if \(d\.geste === 'prix'\) \{ allerA\('ou'\); setConfPrix\(true\); \}/.test(EA)   /* (24 déc., ia-prix-propose) « prix » ⇒ la feuille « Publier à ce prix ? » juste avant de publier */
    && /if \(!seulGo \|\| etape !== 'ou' \|\| phase !== 'photos'\) return; setSeulGo\(false\); reserver\(\);/.test(EA), 'S6 « Créer » lancé par VRM seulement sur « publier », une fois, au rendu suivant ; « prix » ⇒ la feuille « Publier à ce prix ? » (24 déc.)');
  dit(/auto=\{!!\(seul && seul\.geste === 'publier'\)\}/.test(EA) && /if \(job\) \{ refAuto\.current = true; return; \}/.test(FP) && /annulerFileAussi\(M, \['vinted:' \+ cle\(fiche\.numero\)\]\)/.test(FP) && /demandesFile\(/.test(FP),
    'S6 la file EXISTANTE (jamais deux tâches), « Annuler » en un toucher');
  dit(/publierSeulDansOffre\(/.test(RG) && /indisponible=\{!offreSeul\.ok\}/.test(RG), 'S6 Réglages : l’interrupteur fermé hors offre à 20 €');
  return rouges;
}

(async () => {
  const r = await passe(null);
  if (PROUVE) {
    let manque = 0;
    for (const m of Object.keys(MUTATIONS)) { let x; try { x = await passe(m); } catch (e) { x = 'erreur : ' + e.message; } const ok = x && x !== 0; console.log(`${ok ? '  ✅' : '  ❌'} mutation « ${m} » : ${ok ? x + ' rouge(s)' : 'le banc reste vert'}`); if (!ok) manque++; }
    console.log(manque ? `\n❌ --prouve : ${manque} mutation(s) non attrapée(s)` : '\n✅ --prouve : chaque mutation rougit');
    if (manque) process.exitCode = 1;
  }
  console.log(`\n${r ? '❌' : '✅'} audit-publier-seul : ${r ? r + ' rouge(s)' : 'tout est vert'}`);
  if (r) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
