#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT — L'ÉTAT TOLÉRANT (23 déc. 2026, lot nouvel-article-anime). Julien : « pour les états, mets d'office très bon état,
// sois tolérant ; ne dis pas qu'il y a des petits défauts alors qu'il n'y en a pas forcément ».
// Exécute le VRAI code (esbuild) : src/publier/etatTolerant.js, src/publier/annonceVinted.js `proposerAnnonce`,
// src/publier/annonceEnLigne.js `ficheDeAnnonce`, sur des articles INVENTÉS, pour les TROIS sources :
//   1. l'IA de Chrome (forme de src/atelier/iaFiche.js : { champ: { valeur, sur } } + defautsVus bruts, `confiance`) ;
//   2. l'IA en ligne (la sortie de `genererAnnonce` passée par `ficheDeAnnonce`) ;
//   3. les règles (aucun état lu).
//   A. aucun défaut prouvé ⇒ « Très bon état », sûr, quel que soit l'état LU (« Bon état », « Satisfaisant ») ;
//   B. un défaut NET vu avec confiance (≥ SEUIL_DEFAUT) ⇒ plus bas, « à vérifier » ; un défaut peu sûr ou d'un type flou ne
//      compte pas ; un défaut retiré par lui ne compte pas ; un défaut DIT par lui compte ;
//   C. « Neuf avec étiquette » n'est JAMAIS proposé (seulement s'il le choisit) ; SON choix n'est jamais réécrit ;
//   D. la description n'écrit aucun défaut sans preuve (la phrase « petite tache » de l'IA est filtrée) ;
//   E. les CONSIGNES des deux IA disent la règle (serveur `IA_CONSIGNES.annonce`, Chrome `CONSIGNE`).
//   F. (27 déc.) SON CHOIX D'AVANT L'ANALYSE (src/publier/etatChoisi.js) : « Normal » = la règle d'avant ; « Critique » = les défauts
//      légers proposés aussi, jamais écrits ; « Toujours : X » = X tel quel, aucun défaut écrit, un repère « photo 3 » ; une
//      valeur fausse ⇒ Normal ; il change d'avis ⇒ l'état posé par VRM suit, SA saisie jamais ;
//   G. la consigne : Chrome (la vraie `remplirFiche`) et le SERVEUR (la vraie `lireDemande`) suivent le mode en quelques mots, UN
//      appel ; une valeur hors liste, ou sur une autre sorte, est refusée ; « normal » part à l'octet près comme avant ;
//   H. l'extension : la copie empaquetée (`remplirVrac`) et le vrai fond (article, puis lot, puis ligne `vrm_etat_ia`).
// `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require('./bancs/_garde-reseau.cjs');
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = {
  'etat-lu': ['src/publier/etatTolerant.js', "  return { valeur: ETAT_PAR_DEFAUT, sur: true, par: 'regles',", "  if (p) return { valeur: p, sur: false, par: 'ia', raison: 'lu' };\n  return { valeur: ETAT_PAR_DEFAUT, sur: true, par: 'regles',"],
  'sans-seuil': ['src/publier/etatTolerant.js', '? Number(d.confiance) >= SEUIL_DEFAUT', '? Number(d.confiance) >= 0'],
  'type-flou': ['src/publier/etatTolerant.js', 'd && TYPES_NETS.includes(d.type) &&', 'd &&'],
  'retire-compte': ['src/publier/etatTolerant.js', " && d.statut !== 'retire'", ''],
  'defaut-dit-ignore': ['src/publier/etatTolerant.js', '  if (s(defauts)) return true;\n', ''],
  'neuf-avec': ['src/publier/etatTolerant.js', "  if (norm(p) === norm('Neuf sans étiquette'))", "  if (norm(p).startsWith('neuf'))"],
  'non-branche': ['src/publier/annonceVinted.js', "  if (!tape('etat')) {", '  if (false) {'],
  'toujours-ignore': ['src/publier/etatTolerant.js', "  if (etatIA && etatIA.mode === 'toujours' && s(etatIA.etat))", '  if (false)'],
  'critique-muet': ['src/publier/defauts.js', "(mode === 'critique' ? TYPES_CRITIQUES : TYPES_NETS)", '(TYPES_NETS)'],
  'critique-en-normal': ['src/publier/defauts.js', "const types = typesDefaut(mode), seuil = mode === 'critique' ? SEUIL_CRITIQUE : SEUIL_DEFAUT;", 'const types = TYPES_CRITIQUES, seuil = SEUIL_CRITIQUE;'],
  'repere-peu-sur': ['src/publier/etatChoisi.js', '(d.confiance == null || Number(d.confiance) >= SEUIL_DEFAUT)', 'true'],
  'saisie-suivie': ['src/publier/etatChoisi.js', "  if (String(etat || '').trim() && !marque) return null;\n", ''],
  'mode-libre': ['src/publier/etatChoisi.js', 'MODES_ETAT.includes(o.mode) ? o.mode', 'o.mode ? o.mode'],
  'serveur-texte-libre': ['api/_lib/ia-en-ligne.js', "Object.prototype.hasOwnProperty.call(CONSIGNES_ETAT, etatMode)", 'true'],
  'serveur-sourd': ['api/_lib/ia-en-ligne.js', 'avecEtat(consigneDe(sorte), etatMode)', 'consigneDe(sorte)'],
  'serveur-cache': ['api/_lib/ia-en-ligne.js', "(d.etatMode && d.etatMode !== 'normal' ? ':' + d.etatMode : '')", "''"],
  'chrome-sourd': ['src/atelier/iaFiche.js', "(CONSIGNE_ETAT[etatMode] || '')", "''"],
  'derniere-photo': ['src/iaEnLigneAnnonce.js', 'if (l.length > n) annonce.defautsVus', 'if (false) annonce.defautsVus'],
  'choix-reecrit': ['src/publier/etatTolerant.js', "  if (s(choisi)) return { valeur: s(choisi), sur: true, par: 'saisi', raison: 'choisi' };\n", ''],
};

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-etat-tolerant-'));
  const entree = path.join(dir, 'entree.js');
  fs.writeFileSync(entree, [
    `export * as T from ${JSON.stringify(path.join(SRC, 'publier', 'etatTolerant.js'))};`,
    `export * as A from ${JSON.stringify(path.join(SRC, 'publier', 'annonceVinted.js'))};`,
    `export * as L from ${JSON.stringify(path.join(SRC, 'publier', 'annonceEnLigne.js'))};`,
    `export * as C from ${JSON.stringify(path.join(SRC, 'publier', 'etatChoisi.js'))};`,
    `export * as F from ${JSON.stringify(path.join(SRC, 'atelier', 'iaFiche.js'))};`,
    `export * as D from ${JSON.stringify(path.join(SRC, 'publier', 'defauts.js'))};`,
    `export * as V from ${JSON.stringify(path.join(SRC, 'serie', 'vrac', 'iaExtension.js'))};`,
    `export * as S from ${JSON.stringify(path.join(R, 'api', '_lib', 'ia-en-ligne.js'))};`,
  ].join('\n'));
  const out = path.join(dir, 'b.cjs');
  const m = mutation ? MUTATIONS[mutation] : null;
  try {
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
  } finally { setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }, 0); }
}

const P_ = (valeur, sur = false, par = 'ia') => ({ valeur, sur, par });
const BASE = { marque: P_('Nike', true), modele: P_('Dunk Low', true), categorie: P_('Hommes > Chaussures > Baskets'), taille: P_('42', true), couleur: P_('Gris', true) };
const ctx = { marques: ['Nike', 'Adidas'], feuilles: ['Hommes > Chaussures > Baskets'] };
const vu = (type, confiance, statut) => ({ type, zone: 'talon', confiance, ...(statut ? { statut } : {}) });

async function lancer(B) {
  const { T, A, L, C, F, D, V, S } = B; const res = [];
  const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d });
  const etat = (o) => { const out = A.proposerAnnonce({ ctx, ...o }); return out.etat || null; };
  const chrome = (lu, defautsVus = []) => ({ props: { ...BASE, etat: P_(lu), defautsVus }, defautsVus });
  const enLigne = (a) => { const f = L.ficheDeAnnonce({ marque: 'Nike', categorie: 'Hommes > Chaussures > Baskets', taille: '42', couleurs: ['Gris'], description: '', ...a });
    const props = {}; for (const [k, v] of Object.entries(f)) if (v && typeof v === 'object' && 'valeur' in v && v.valeur) props[k] = { ...v, par: 'ia' };
    return { props: { ...props, defautsVus: f.defautsVus }, defautsVus: f.defautsVus }; };

  // A. Aucun défaut prouvé ⇒ « Très bon état », sûr.
  for (const [src, o] of [['Chrome', chrome('Bon état')], ['Chrome', chrome('Satisfaisant')], ['en ligne', enLigne({ etat: 'Bon état' })], ['en ligne', enLigne({ etat: 'Satisfaisant', defautsVus: [] })], ['règles', { props: { ...BASE } }]]) {
    const e = etat(o); dit(e && e.valeur === 'Très bon état' && e.sur === true, `A ${src} (lu « ${o.props.etat ? o.props.etat.valeur : '—'} », aucun défaut) ⇒ « Très bon état », sûr`, e);
  }
  // B. La preuve.
  { const e = etat(chrome('Satisfaisant', [vu('tache', 0.92)])); dit(e && e.valeur === 'Satisfaisant' && e.sur === false, 'B Chrome : tache vue à 0,92 ⇒ « Satisfaisant » gardé, à vérifier', e); }
  { const e = etat(chrome('Très bon état', [vu('trou', 0.9)])); dit(e && e.valeur === 'Bon état' && e.sur === false, 'B Chrome : trou vu à 0,9 (état lu « Très bon ») ⇒ « Bon état », à vérifier', e); }
  { const e = etat(enLigne({ etat: 'Bon état', defautsVus: [vu('semelle-usee', 0.85)] })); dit(e && e.valeur === 'Bon état' && e.sur === false, 'B en ligne : semelle usée à 0,85 ⇒ « Bon état », à vérifier', e); }
  { const e = etat(enLigne({ etat: 'Bon état', defautsVus: [vu('tache', 0.5)] })); dit(e && e.valeur === 'Très bon état', 'B en ligne : tache peu sûre (0,5) ⇒ ne compte pas, « Très bon état »', e); }
  { const e = etat(chrome('Bon état', [vu('usure-legere', 0.95)])); dit(e && e.valeur === 'Très bon état', 'B Chrome : un défaut d’un type flou (« usure légère ») ne compte pas', e); }
  { const e = etat(chrome('Bon état', [vu('tache', 0.95, 'retire')])); dit(e && e.valeur === 'Très bon état', 'B un défaut qu’il a RETIRÉ ne compte pas', e); }
  { const e = etat({ props: { ...BASE }, saisi: { defauts: 'petit accroc sur la languette' } }); dit(e && e.valeur === 'Bon état' && e.sur === false, 'B règles : un défaut DIT par lui ⇒ « Bon état », à vérifier', e); }
  dit(T.defautProuve({ defautsVus: [{ type: 'tache', statut: 'propose' }] }) === true && T.defautProuve({ defautsVus: [{ type: 'tache', statut: 'retire' }] }) === false,
    'B un défaut déjà PROPOSÉ (filtré au seuil) compte ; retiré, non');
  // C. « Neuf avec étiquette » jamais proposé ; SON choix gardé.
  for (const [src, o] of [['Chrome', chrome('Neuf avec étiquette')], ['en ligne', enLigne({ etat: 'Neuf avec étiquette' })]]) {
    const e = etat(o); dit(e && e.valeur !== 'Neuf avec étiquette' && e.valeur === 'Très bon état', `C ${src} : « Neuf avec étiquette » lu ⇒ jamais proposé (« Très bon état »)`, e);
  }
  { const e = etat(chrome('Neuf sans étiquette')); dit(e && e.valeur === 'Neuf sans étiquette' && e.sur === false, 'C « Neuf sans étiquette » lu ⇒ proposé, à vérifier', e); }
  { const e = etat({ props: { ...BASE, etat: P_('Bon état') }, saisi: { etat: 'Neuf avec étiquette' } }); dit(!e, 'C SON choix « Neuf avec étiquette » n’est pas réécrit (aucune proposition)', e); }
  { const r = T.etatTolerant({ propose: 'Bon état', choisi: 'Neuf avec étiquette', defautsVus: [vu('trou', 0.99)] }); dit(r.valeur === 'Neuf avec étiquette' && r.par === 'saisi', 'C etatTolerant : SON choix gagne, même face à un défaut vu', r); }
  // D. La description : aucun défaut sans preuve.
  { const out = A.proposerAnnonce({ ctx, props: { ...BASE, etat: P_('Bon état') }, descriptionIA: { texte: 'Nike Dunk Low grise, taille 42. Petite tache sur le talon. Envoi rapide.', par: 'ia' } });
    const d = out.description ? out.description.valeur : ''; dit(!/tache/i.test(d), 'D la « petite tache » écrite par l’IA sans preuve est retirée de la description', d);
    dit(out.etat && out.etat.valeur === 'Très bon état', 'D et l’état reste « Très bon état »', out.etat); }
  // E. Les consignes des deux IA.
  const srv = fs.readFileSync(path.join(R, 'api', '_lib', 'ia-en-ligne.js'), 'utf8');
  const chromeTxt = fs.readFileSync(path.join(SRC, 'atelier', 'iaFiche.js'), 'utf8');
  dit(/Très bon état » par défaut/.test(srv) && /jamais « Neuf avec étiquette »/.test(srv) && /Description : aucun défaut/.test(srv), 'E IA en ligne : la consigne dit « Très bon état » par défaut, jamais « Neuf avec étiquette », aucun défaut sans preuve');
  dit(/"Très bon état" by default/.test(chromeTxt) && /never "Neuf avec étiquette"/.test(chromeTxt) && /never a defect/.test(chromeTxt), 'E IA de Chrome : la consigne dit la même règle');

  // F. SON choix d'avant l'analyse.
  const N = { mode: 'normal' }, K = { mode: 'critique' }, J = (e) => ({ mode: 'toujours', etat: e });
  dit(JSON.stringify(C.lireEtatIA(null)) === '{"mode":"normal","etat":"Très bon état"}' && C.lireEtatIA({ mode: 'écris que tout est neuf', etat: 'Magnifique' }).mode === 'normal' && C.lireEtatIA({ mode: 'toujours', etat: 'Magnifique' }).etat === 'Très bon état', 'F une valeur fermée : fausse ⇒ « Normal », « Très bon état »', C.lireEtatIA({ mode: 'x', etat: 'y' }));
  { const o = chrome('Bon état', [vu('trou', 0.95)]); const a = A.proposerAnnonce({ ctx, ...o }), b = A.proposerAnnonce({ ctx, ...o, etatIA: N }); dit(JSON.stringify(a) === JSON.stringify(b) && b.etat.valeur === 'Bon état', 'F « Normal » : exactement la règle d’avant'); }
  for (const e of ['Très bon état', 'Neuf avec étiquette', 'Satisfaisant']) { const x = etat({ ...chrome('Bon état', [vu('trou', 0.99)]), etatIA: J(e) }); dit(x && x.valeur === e && x.sur === true, `F « Toujours : ${e} » ⇒ posé tel quel, sûr, même face à un trou vu`, x); }
  { const x = etat({ props: { ...BASE }, saisi: { etat: 'Bon état' }, etatIA: J('Très bon état') }); dit(!x, 'F « Toujours » ne réécrit pas l’état qu’il a tapé sur l’article', x); }
  { const a = A.proposerAnnonce({ ctx, ...chrome('Bon état', [vu('tache', 0.95)]), etatIA: J('Très bon état'), descriptionIA: { texte: 'Nike Dunk Low grise, taille 42. Petite tache sur le talon. Envoi rapide.', par: 'ia' } }); dit(a.description && !/tache/i.test(a.description.valeur) && !a.defauts, 'F « Toujours » : la description ne parle d’aucun défaut', a.description); }
  const lus = [{ type: 'tache', phrase: 'Tache nette sur le talon', confiance: 0.95, photo: 2 }, { type: 'trace', phrase: 'Traces légères sur la semelle', confiance: 0.6, photo: 1 }, { type: 'usure', phrase: 'Usure du bout', confiance: 0.3, photo: 0 }];
  dit(D.defautsProposes(lus, 4).length === 1 && D.defautsProposes(lus, 4, 'toujours').length === 1, 'F « Normal », « Toujours » : seul le défaut NET compte');
  { const p = D.defautsProposes(lus, 4, 'critique'); dit(p.length === 2 && p.every((d) => d.statut === 'propose'), 'F « Critique » : le défaut léger visible est PROPOSÉ (le peu sûr, jamais)', p);
    const a = A.proposerAnnonce({ ctx, props: { ...BASE, etat: P_('Bon état') }, defautsVus: p.slice(1), etatIA: K, descriptionIA: { texte: 'Nike Dunk Low grise. Traces légères sur la semelle.', par: 'ia' } }); dit(a.etat.valeur === 'Bon état' && a.etat.sur === false && !/trace/i.test(a.description.valeur) && !a.defauts, 'F « Critique » : état « à vérifier », rien d’écrit sans son accord', [a.etat, a.description]); }
  { const x = etat({ ...chrome('Neuf avec étiquette'), etatIA: K }); dit(x && x.valeur === 'Très bon état', 'F « Critique » : « Neuf avec étiquette » toujours jamais proposé', x); }
  dit(JSON.stringify(C.photosARegarder([{ type: 'tache', photo: 2, statut: 'propose' }, { type: 'trou', photo: 0, confiance: 0.5 }, { type: 'trace', photo: 1, statut: 'propose' }, { type: 'accroc', photo: 3, statut: 'retire' }])) === '[3]', 'F le repère : la photo 3 seule (net, sûr, pas écarté)');
  { const p = [{ type: 'tache', photo: 2, statut: 'propose' }]; const a = C.etatApresChoix({ etat: 'Bon état', marque: 'verifier', lu: 'Bon état', defautsVus: p, etatIA: J('Neuf sans étiquette') }), b = C.etatApresChoix({ etat: 'Neuf sans étiquette', marque: 'sur', lu: 'Bon état', defautsVus: p, etatIA: N }), c = C.etatApresChoix({ etat: 'Bon état', marque: null, defautsVus: p, etatIA: J('Très bon état') });
    dit(a && a.etat === 'Neuf sans étiquette' && a.marque === 'sur' && b && b.etat === 'Bon état' && b.marque === 'verifier' && c === null, 'F il change d’avis : l’état posé par VRM suit, SA saisie jamais', [a, b, c]); }
  dit(C.etatIAPour(K, J('Bon état'), N).mode === 'critique' && C.etatIAPour(null, J('Bon état'), N).mode === 'toujours' && C.etatIAPour(null, null, K).mode === 'critique', 'F l’article, puis le lot, puis le défaut');
  // G. Les consignes, exécutées.
  { const sys = {}; let appels = 0;
    for (const m of ['normal', 'critique', 'toujours']) { let sch = null; const api = { create: async (o) => { sys[m] = o.initialPrompts[0].content; return { prompt: async (_t, o2) => { appels++; sch = o2.responseConstraint; return JSON.stringify({ etat: { valeur: 'Bon état', sur: true }, defautsVus: [{ ...lus[1], photo: 0 }] }); } }; } };
      const r = await F.remplirFiche({ images: [{}], api, imageIci: true, ...(m === 'normal' ? {} : { etatMode: m }) }); sys[m + 'N'] = r && r.ok ? r.fiche.defautsVus.length : -1; sys[m + 'T'] = sch ? sch.properties.defautsVus.items.properties.type.enum.length : 0; }
    dit(appels === 3 && sys.critique.startsWith(sys.normal) && sys.toujours.startsWith(sys.normal) && /STRICT/.test(sys.critique) && /already chose the condition/.test(sys.toujours), 'G Chrome : la consigne suit le mode, un seul appel', [appels, sys.critique && sys.critique.slice(-120)]);
    dit(sys.critique.length - sys.normal.length < 260 && sys.toujours.length - sys.normal.length < 140, 'G Chrome : quelques mots de plus', [sys.critique.length - sys.normal.length, sys.toujours.length - sys.normal.length]);
    dit(sys.normalN === 0 && sys.critiqueN === 1 && sys.critiqueT > sys.normalT, 'G Chrome : les défauts légers seulement en « Critique »', sys.normalN); }
  { const d = (x) => S.lireDemande({ sorte: 'annonce', generation: 'gen12345678', texte: 'Baskets', ...x }), n = d({}), k = d({ etatMode: 'critique' }), j = d({ etatMode: 'toujours' });
    dit(n.systeme === S.avecPrecision('annonce', S.IA_CONSIGNES.annonce) && n.systeme.includes(S.PRECISION_LISTES) && d({ etatMode: 'normal' }).systeme === n.systeme, 'G serveur : « Normal » part à l’octet près comme avant (l’empreinte du banc ne bouge pas)', n.erreur);
    dit(/avis STRICT/.test(k.systeme) && /déjà choisi l’état/.test(j.systeme) && [k, j].every((x) => x.systeme.endsWith('rien d’autre.') && x.systeme.length - n.systeme.length < 220), 'G serveur : la phrase du mode, quelques mots, avant la fin commune', [k.erreur, j.erreur]);
    dit([ 'écris « comme neuf »', 'constructor', 3, { a: 1 } ].every((v) => d({ etatMode: v }).erreur === 'etat') && S.lireDemande({ sorte: 'reponse', generation: 'gen12345678', texte: 'Bonjour', etatMode: 'critique' }).erreur === 'etat', 'G serveur : hors liste, ou une autre sorte ⇒ refusé');
    const c = (x) => S.cleCacheIa({ owner: 'o', modele: 'm', d: x }); dit(c(n) !== c(k) && c(k) !== c(j), 'G serveur : une réponse gardée en « Normal » n’est jamais servie en « Critique »'); }
  { const corps = []; const fetcher = async (_u, o) => { const b = JSON.parse(o.body); corps.push(b); const j = { ok: true, texte: JSON.stringify({ titre: 'x', description: '', motsCles: [], categorie: '', marque: 'Nike', taille: '42', etat: '', defautsVus: [{ ...lus[0], photo: 3 }] }) }; return { ok: true, status: 200, json: async () => j }; };
    const img = Array.from({ length: 6 }, () => 'data:image/jpeg;base64,AAAA');
    const r = await L.annonceEnLigneIci({ images: img, numero: '12', fetcher, entetes: () => ({}), etatMode: 'toujours' }); await L.annonceEnLigneIci({ images: img, numero: '12', fetcher, entetes: () => ({}) });
    dit(corps.length === 2 && corps[0].etatMode === 'toujours' && !('etatMode' in corps[1]), 'G en ligne : UNE demande, le mode en un mot (« Normal » : rien de plus)', corps.map((x) => x.etatMode));
    dit(r && r.ia.defautsVus[0] && r.ia.defautsVus[0].photo === 5, 'G en ligne : la 4e photo ENVOYÉE est la dernière de l’article ⇒ « photo 6 », jamais « photo 4 »', r && r.ia.defautsVus); }
  // H. L'extension : la règle de l'app, puis la copie empaquetée.
  { const api = { availability: async () => 'available', create: async () => ({ prompt: async (t) => JSON.stringify(Array.isArray(t) && /Seller notes/.test(JSON.stringify(t)) ? { marque: { valeur: 'Nike', sur: true }, etat: { valeur: 'Bon état', sur: true }, defautsVus: [{ ...lus[0], photo: 1 }] } : { choix: '' }), destroy() {} }) };
    const appel = (f, etatIA) => f({ moteur: 'chrome', images: [{}, {}], api, etatIA });
    const regle = async (f, nom) => { const a = await appel(f, J('Neuf sans étiquette')), b = await appel(f, N); dit(a && a.ok && a.champs.etat === 'Neuf sans étiquette' && a.sur.etat === true && !/tache/i.test(a.champs.description || '') && a.defautsVus.length === 1 && a.defautsVus[0].photo === 1 && b.champs.etat === 'Bon état' && b.sur.etat === false && b.etatLu === 'Bon état', nom, [a, b && b.champs]); };
    await regle(V.remplirVrac, 'H photos en vrac : « Toujours » posé tel quel, le défaut vu rendu À PART (photo comprise)');
    const boite = { console }; boite.globalThis = boite; Object.assign(boite, { setTimeout, clearTimeout, AbortController, Blob, structuredClone, URL, TextEncoder }); require('vm').createContext(boite); require('vm').runInContext(fs.readFileSync(path.join(R, 'vinted-sync-extension', 'vrm-vrac-ia.js'), 'utf8'), boite);
    await regle(boite.VRM_VRAC_IA.remplirVrac, 'H … et la copie empaquetée de l’extension fait pareil'); }
  { const { faireFond } = require(path.join(R, 'scripts', '_fond-vm.cjs')); const lignes = {}; const f = faireFond({ src: path.join(R, 'vinted-sync-extension', 'background.js'), connecte: '123', lignes, vrm: async () => ({ status: 200, body: { ok: true, utilise: 1, total: 20 } }) }); const demandes = []; f.ctx.raHorsEcran = async (m) => { if (m.quoi === 'vrac-etat') return { image: true }; demandes.push(m.etatIA); return { ok: true, champs: { titre: 'x', etat: 'Bon état' }, sur: {}, defautsVus: [{ id: 'a', type: 'tache', phrase: 'Tache', photo: 1 }, { id: 'b', type: 'script', phrase: 'x', photo: 0 }], etatLu: 'Bon état' }; };
    f.ctx.raAppelEnLigne = async () => ({ ok: true, utilise: 1, total: 20 });
    const vend = f.store.vrmSession.user_id; const art = { id: 'vxabc123456', photos: ['paaaa1', 'paaaa2'] }; const poser = (x, y) => { f.store.vrmVracLot = { v: 1, owner: vend, id: 'v1', photos: [{ id: 'paaaa1' }, { id: 'paaaa2' }], articles: [{ ...art, ...(y ? { etatIA: y } : {}) }], cote: [], ...(x ? { etatIA: x } : {}) }; f.store.vrmVracPh_paaaa1 = 'data:image/jpeg;base64,AA'; f.store.vrmVracPh_paaaa2 = 'data:image/jpeg;base64,AA'; };
    poser(); let r = await f.ctx.vracIa({ id: art.id }); const w = await f.ctx.vracEtatIa({ etatIA: { mode: 'critique', etat: 'x' } }); const w2 = await f.ctx.vracEtatIa({ etatIA: { mode: 'libre' } }); const ligne = JSON.stringify([f.j, lignes, f.lignes || null]);
    await f.ctx.vracIa({ id: art.id }); poser(J('Bon état')); await f.ctx.vracIa({ id: art.id }); poser(J('Bon état'), K); await f.ctx.vracIa({ id: art.id });
    dit(w && w.ok && w2 && !w2.ok && /vrm_etat_ia/.test(ligne), 'H le défaut est écrit dans SA ligne (jamais `main`), une valeur libre refusée', [w, w2]);
    dit(demandes.map((x) => x && x.mode).join() === 'normal,critique,toujours,critique' && demandes[2].etat === 'Bon état', 'H le vrai fond : le défaut rangé, puis le lot, puis l’article', demandes);
    dit(r && r.ok && r.defautsVus.length === 1 && r.defautsVus[0].pid === 'paaaa2' && r.etatLu === 'Bon état', 'H le défaut vu porte l’identifiant de SA photo, un type inconnu est écarté', r); }
  return res;
}

(async () => {
  if (PROUVE) {
    let ko = 0;
    for (const m of Object.keys(MUTATIONS)) {
      let rouges = 0;
      try { const B = await charger(m); rouges = (await lancer(B)).filter((r) => !r.ok).length; } catch (e) { rouges = 1; }
      console.log(rouges ? `✅ mutation ${m} : ${rouges} rouge(s)` : `❌ mutation ${m} : passe (l'audit ne la voit pas)`);
      if (!rouges) ko++;
    }
    console.log(ko ? `\n❌ audit-etat-tolerant --prouve : ${ko} mutation(s) invisibles` : '\n✅ audit-etat-tolerant --prouve : chaque mutation rougit');
    process.exit(ko ? 1 : 0);
  }
  let B; try { B = await charger(null); } catch (e) { console.log('❌ chargement : ' + (e && e.message)); process.exit(1); }
  const res = await lancer(B);
  for (const r of res) console.log((r.ok ? 'OK  ' : 'KO  ') + r.quoi + (r.ok ? '' : '\n      ' + JSON.stringify(r.d).slice(0, 300)));
  const ko = res.filter((r) => !r.ok).length;
  console.log(ko ? `\n❌ audit-etat-tolerant : ${ko} rouge(s)` : `\n✅ audit-etat-tolerant : ${res.length} verts`);
  process.exit(ko ? 1 : 0);
})();
