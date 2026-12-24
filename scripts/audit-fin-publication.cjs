#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT — PRÉPARÉE SUR LE TÉLÉPHONE, PUBLIÉE DÈS QUE L'EXTENSION EST CONNECTÉE (22 déc., annonce-complete). Exécute le VRAI code
// (esbuild) : src/publier/finPublication.js (l'état affiché), src/atelier/publier.js `demandesFile` (la demande), le bloc
// <file-aussi-regle> de src/enAttente/fileAussi.js (la file EXISTANTE, recopiée telle quelle dans l'extension), et
// api/_lib/enligne-notif.js `notifierEnLigne` (la notification unique).
//   1. Une fois en file : publiée UNE fois (la même demande deux fois ⇒ refusée « deja ») ; au nom du compte CHOISI.
//   2. « Dès que mon ordinateur est connecté » : la tâche est prise par l'extension (jamais retenue « attendre ») ; programmée ⇒
//      jamais avant SON heure.
//   3. « En ligne ✓ » SEULEMENT quand la relecture du dressing a relié SON identifiant ; sinon « à confirmer ».
//   4. Refus (pas su, arrêté) ⇒ « Refusée : raison » ; mauvais compte dans l'onglet = refus PASSAGER (la tâche reste, rien parti).
//   5. La notification « en ligne » : une seule par article, même appelée deux fois (deux ordinateurs).
// `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');
const MUTATIONS = {
  'en-ligne-sans-relecture': ['src/publier/finPublication.js', "    return { etat: vu ? 'en-ligne' : 'a-confirmer' };", "    return { etat: 'en-ligne' };"],
  'refus-cache': ['src/publier/finPublication.js', "  if (j.etat === 'pas-su' || j.etat === 'arrete') return { etat: 'refusee', raison };\n", ''],
  'programmee-ignoree': ['src/publier/finPublication.js', "  if (Number.isFinite(a) && a > maintenant) return { etat: 'programmee', a };\n", ''],
  'defaut-faux': ['src/publier/finPublication.js', "return extConnectee ? '' : 'connecte';", "return 'main';"],
  'attendre-pose': ['src/publier/FinPublication.jsx', "attendre: {} });", "attendre: { vinted: true } });"],
};
async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-fin-publication-'));
  const entree = path.join(dir, 'entree.js');
  fs.writeFileSync(entree, [`export * as F from ${JSON.stringify(path.join(SRC, 'publier', 'finPublication.js'))};`, `export * as A from ${JSON.stringify(path.join(SRC, 'atelier', 'publier.js'))};`,
    `export * as Q from ${JSON.stringify(path.join(SRC, 'enAttente', 'fileAussi.js'))};`, `export * as N from ${JSON.stringify(path.join(R, 'api', '_lib', 'enligne-notif.js'))};`].join('\n'));
  const out = path.join(dir, 'b.cjs'); const m = mutation ? MUTATIONS[mutation] : null;
  await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent',
    plugins: [{ name: 'a', setup(b) {
      b.onResolve({ filter: /App\.jsx$/ }, () => ({ path: 'app', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const SUPABASE_URL = "https://banc.invalid"; export const sbAuth = () => ({}); export const AUTH = {};', loader: 'js' }));
      if (m && m[0].endsWith('.js')) b.onLoad({ filter: new RegExp(path.basename(m[0]).replace('.', '\\.') + '$') }, (a) => {
        if (!a.path.endsWith(m[0].split('/').join(path.sep))) return undefined;
        const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
        return { contents: s.replace(m[1], m[2]), loader: 'js' };
      });
    } }] });
  const B = require(out);
  // La source de l'écran (la demande qu'il écrit) : lue telle quelle, mutée s'il le faut.
  let jsx = fs.readFileSync(path.join(SRC, 'publier', 'FinPublication.jsx'), 'utf8');
  if (m && m[0].endsWith('.jsx')) { if (!jsx.includes(m[1])) throw new Error('mutation introuvable : ' + mutation); jsx = jsx.replace(m[1], m[2]); }
  B.jsx = jsx; return B;
}
async function lancer(B) {
  const { F, A, Q, N } = B; const res = []; const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d });
  const cle = (v) => String(v == null ? '' : v).trim().toUpperCase();
  const fiche = { id: 'fiche12abc', numero: '12' };
  // L'écran écrit la demande avec `attendre` tel qu'IL le passe (lu dans sa source).
  const att = /attendre: \{ vinted: true \}/.test(B.jsx.split('const dem = demandesFile')[1] || '') ? { vinted: true } : {};
  const dem = A.demandesFile({ fiche, choix: { vinted: 'compteB' }, taches: {}, avant: {}, cle, attendre: att });
  dit(dem.length === 1 && dem[0].compte === 'compteB', '1 une demande, au nom du compte CHOISI', dem);
  let L = { jobs: {} }; const t0 = 1766400000000;
  const x1 = Q.faDemande(dem[0], L, t0, cle); if (x1.ok) L.jobs[x1.cle] = x1.job;
  const x2 = Q.faDemande(dem[0], L, t0 + 1000, cle);
  dit(x1.ok && !x2.ok && x2.code === 'deja', '1 en file deux fois ⇒ refusée « deja » (publiée une seule fois)', [x1, x2]);
  const p = Q.faProchaine(L, 'vinted', t0 + 5000);
  dit(p && p.cle === x1.cle, '2 « dès que connecté » : l\'extension la prend (jamais retenue « attendre »)', p);
  dit(Q.faProchaine(L, 'leboncoin', t0 + 5000) === null, '2 un autre site ne la prend pas');
  const prog = Q.faDemande({ ...dem[0], numero: '13', prog: { a: t0 + 3600000, e: 0, j: 0, id: 'p1' } }, { jobs: {} }, t0, cle);
  const Lp = { jobs: { [prog.cle]: prog.job } };
  dit(Q.faProchaine(Lp, 'vinted', t0 + 60000) === null && Q.faProchaine(Lp, 'vinted', t0 + 3600001), '2 programmée : jamais avant SON heure, prise à l\'heure');
  dit(F.etatAnnonceFile(prog.job, null, t0).etat === 'programmee', '2 l\'état dit « Programmée »');
  // Mauvais compte dans l'onglet : l'extension rend `autre-compte`, refus PASSAGER ⇒ la tâche reste en attente, rien n'est parti.
  dit(Q.FA_PASSAGERS.test('autre-compte') && Q.FA_PASSAGERS.test('vinted-autre'), '4 mauvais compte dans l\'onglet = refus passager (rien envoyé, la tâche attend)');
  const jf = { ...L.jobs[x1.cle], etat: 'fait', id: '9876543210' };
  dit(F.etatAnnonceFile(jf, new Set()).etat === 'a-confirmer', '3 « faite » mais pas relue ⇒ « à confirmer », jamais « En ligne »');
  dit(F.etatAnnonceFile(jf, F.idsLusDe({ 9876543210: { numero: '12' } })).etat === 'en-ligne', '3 relue dans le dressing ⇒ « En ligne ✓ »');
  dit(F.etatAnnonceFile(jf, F.idsLusDe({ 1111111111: { numero: '12' } })).etat === 'a-confirmer', '3 un AUTRE identifiant relu ne confirme rien');
  dit(F.etatAnnonceFile({ ...jf, etat: 'pas-su', raison: 'captcha' }).etat === 'refusee' && F.etatAnnonceFile({ ...jf, etat: 'pas-su', raison: 'captcha' }).raison === 'captcha', '4 refus ⇒ « Refusée : raison »');
  dit(F.etatAnnonceFile({ ...jf, etat: 'attente' }, null, t0).etat === 'attente', '4 en attente ⇒ « En attente de l\'extension »');
  dit(F.choixParDefaut({ extConnectee: false }) === 'connecte' && F.choixParDefaut({ extConnectee: true }) === '', 'le choix par défaut : « dès que connecté » si l\'extension n\'est pas là');
  // 5. Notification unique (deux ordinateurs appellent deux fois).
  let memo = null; const pousses = [];
  const deps = { cle: 'vinted:12', lireJobs: async () => ({ 'vinted:12': { site: 'vinted', numero: '12', etat: 'fait', id: '9876543210', titre: 'T' } }), prefs: async () => ({}), getRow: async () => memo, ecrire: async (k, v) => { memo = v; return true; }, pousser: async (x) => { pousses.push(x); return { sent: 1 }; }, maintenant: t0 };
  await N.notifierEnLigne(deps); await N.notifierEnLigne(deps);
  dit(pousses.length === 1, '5 « Ton annonce est en ligne » : une seule notification, même appelée deux fois', pousses.length);
  return res;
}
(async () => {
  if (!PROUVE) { const res = await lancer(await charger(null)); for (const x of res) console.log(`  ${x.ok ? '✅' : '❌'} ${x.quoi}` + (x.ok || x.d === undefined ? '' : '\n       ' + JSON.stringify(x.d).slice(0, 300))); const r = res.filter((x) => !x.ok).length; console.log(`\n${r ? '❌' : '✅'} audit-fin-publication : ${res.length - r} verts, ${r} rouge(s)`); process.exit(r ? 1 : 0); }
  const r0 = (await lancer(await charger(null))).filter((x) => !x.ok).length; if (r0) { console.log('❌ le code actuel n\'est pas vert'); process.exit(1); }
  let passent = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouges; try { rouges = (await lancer(await charger(m))).filter((x) => !x.ok).length; } catch (e) { console.log(`  ❌ mutation « ${m} » : ${e.message}`); passent++; continue; } console.log(`  ${rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges ? rouges + ' rouge(s)' : 'le banc reste vert'}`); if (!rouges) passent++; }
  console.log(passent ? `\n❌ ${passent} mutation(s) passent` : '\n✅ chaque mutation rougit l’audit'); process.exit(passent ? 1 : 0);
})();
