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
// `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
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
  'choix-reecrit': ['src/publier/etatTolerant.js', "  if (s(choisi)) return { valeur: s(choisi), sur: true, par: 'saisi', raison: 'choisi' };\n", ''],
};

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-etat-tolerant-'));
  const entree = path.join(dir, 'entree.js');
  fs.writeFileSync(entree, [
    `export * as T from ${JSON.stringify(path.join(SRC, 'publier', 'etatTolerant.js'))};`,
    `export * as A from ${JSON.stringify(path.join(SRC, 'publier', 'annonceVinted.js'))};`,
    `export * as L from ${JSON.stringify(path.join(SRC, 'publier', 'annonceEnLigne.js'))};`,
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

function lancer(B) {
  const { T, A, L } = B; const res = [];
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
  return res;
}

(async () => {
  if (PROUVE) {
    let ko = 0;
    for (const m of Object.keys(MUTATIONS)) {
      let rouges = 0;
      try { const B = await charger(m); rouges = lancer(B).filter((r) => !r.ok).length; } catch (e) { rouges = 1; }
      console.log(rouges ? `✅ mutation ${m} : ${rouges} rouge(s)` : `❌ mutation ${m} : passe (l'audit ne la voit pas)`);
      if (!rouges) ko++;
    }
    console.log(ko ? `\n❌ audit-etat-tolerant --prouve : ${ko} mutation(s) invisibles` : '\n✅ audit-etat-tolerant --prouve : chaque mutation rougit');
    process.exit(ko ? 1 : 0);
  }
  let B; try { B = await charger(null); } catch (e) { console.log('❌ chargement : ' + (e && e.message)); process.exit(1); }
  const res = lancer(B);
  for (const r of res) console.log((r.ok ? 'OK  ' : 'KO  ') + r.quoi + (r.ok ? '' : '\n      ' + JSON.stringify(r.d).slice(0, 300)));
  const ko = res.filter((r) => !r.ok).length;
  console.log(ko ? `\n❌ audit-etat-tolerant : ${ko} rouge(s)` : `\n✅ audit-etat-tolerant : ${res.length} verts`);
  process.exit(ko ? 1 : 0);
})();
