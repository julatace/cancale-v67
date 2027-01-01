#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// LE MODE ÉQUIPE, « BIENTÔT » (20 déc. 2026, décision de Julien : « mets-le arrive bientôt, on le fera plus tard »)
// ═══════════════════════════════════════════════════════════════════════════
// Tant que `MODE_EQUIPE_OUVERT` (src/modeEquipe.js) vaut false, AUCUNE entrée du mode équipe n'est utilisable :
//   B1 le drapeau est fermé, et `modeEquipeOuvert()` (EXÉCUTÉ, sans crochet de banc) rend false ;
//   B2 Paramètres → Équipe : la rangée porte `bientot` quand le mode est fermé ; le rendu d'une rangée « Bientôt »
//      n'est ni un bouton, ni un panneau (aucun onClick, aucun data-sous-ouvrir), il montre le badge ;
//   B3 aucun panneau ne s'ouvre pour une rangée « Bientôt » (lien `?reglage=equipe`, recherche) ;
//   B4 la porte de l'aide (`PorteEquipe`) : fermée ⇒ ni lecture de l'équipe, ni invitations, ni colis d'un vendeur ;
//   B5 la fiche d'aide « Inviter un aide » se tait (fichesPour EXÉCUTÉ) ;
//   B6 rien n'est supprimé : EquipeSetting, ColisEquipe, InvitationsEquipe, la porte ouverte et la 016 restent.
// Le rendu (390 et 1512 px) a son banc : scripts/bancs/equipe-bientot.cjs.
//   node scripts/audit-equipe-bientot.cjs                → vert attendu
//   node scripts/audit-equipe-bientot.cjs --mutation=NOM → doit passer au ROUGE (une copie de l'arbre est mutée)
//   node scripts/audit-equipe-bientot.cjs --prouve       → toutes les mutations doivent être vues
// Mutations : drapeau · rangee · rendu · panneau · porte · fiche
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const R = path.join(__dirname, '..');
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').slice(n.length + 3);
const MUT = arg('mutation');
const PROUVE = process.argv.includes('--prouve');

const FICHIERS = ['src/modeEquipe.js', 'src/aideFiches.js', 'src/i18n/aideSupport.js', 'src/aideEcrans.js', 'src/profilVendeur.js', 'src/ecrans/Reglages.jsx', 'src/App.jsx', 'supabase/migrations/016-equipe.sql'];
const MUTATIONS = {
  drapeau: ['src/modeEquipe.js', (s) => s.replace('export const MODE_EQUIPE_OUVERT = false;', 'export const MODE_EQUIPE_OUVERT = true;')],
  rangee: ['src/ecrans/Reglages.jsx', (s) => s.replace(', bientot: !modeEquipeOuvert() },', ' },')],
  rendu: ['src/ecrans/Reglages.jsx', (s) => s.replace('    if (it.bientot) return (\n      <div key={it.id}', '    if (it.bientot) return (\n      <button type="button" onClick={() => ouvrirSous(it.id)} key={it.id}')],
  panneau: ['src/ecrans/Reglages.jsx', (s) => s.replace("it.type === 'panneau' && !it.bientot)", "it.type === 'panneau')")],
  porte: ['src/App.jsx', (s) => s.replace('return modeEquipeOuvert() ? <PorteEquipeOuverte {...props}/> : <PorteEquipeFermee {...props}/>;', 'return <PorteEquipeOuverte {...props}/>;')],
  fiche: ['src/aideFiches.js', (s) => s.replace("&& !(f.bientot === 'equipe' && !modeEquipeOuvert())", '')],
};

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + String(d).slice(0, 240) : ''}`); };
// Le corps d'une fonction du source, de sa déclaration à la suivante au même niveau.
const corps = (src, debut) => { const i = src.indexOf(debut); if (i < 0) return ''; const j = src.indexOf('\nfunction ', i + debut.length); const k = src.indexOf('\nconst ', i + debut.length); const fin = [j, k].filter((x) => x > 0); return src.slice(i, fin.length ? Math.min(...fin) : i + 4000); };

async function juger(racine) {
  delete globalThis.__vrmBancEquipe;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'equipe-bientot-'));
  for (const f of ['src/modeEquipe.js', 'src/aideFiches.js', 'src/i18n/aideSupport.js', 'src/aideEcrans.js', 'src/profilVendeur.js']) {
    fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
    fs.copyFileSync(path.join(racine, f), path.join(tmp, f));
  }
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const M = await import(pathToFileURL(path.join(tmp, 'src/modeEquipe.js')).href);
  dit(M.MODE_EQUIPE_OUVERT === false && M.modeEquipeOuvert() === false, 'B1 le mode équipe est fermé (drapeau false, modeEquipeOuvert() exécuté ⇒ false)');

  const reg = fs.readFileSync(path.join(racine, 'src/ecrans/Reglages.jsx'), 'utf8');
  const app = fs.readFileSync(path.join(racine, 'src/App.jsx'), 'utf8');
  // B2 — la rangée
  const rangee = (/\{ id:'equipe', type:'panneau'[^\n]*/.exec(reg) || [''])[0];
  dit(/bientot: !modeEquipeOuvert\(\)/.test(rangee) && /import \{ modeEquipeOuvert \} from '\.\.\/modeEquipe\.js';/.test(reg), 'B2 la rangée « Équipe » porte `bientot` dès que le mode est fermé', rangee);
  const iB = reg.indexOf('    if (it.bientot) return (');
  const blocB = iB >= 0 ? reg.slice(iB, reg.indexOf('\n    );', iB)) : '';
  dit(!!blocB && /^\s*if \(it\.bientot\) return \(\s*<div /.test(blocB) && !/onClick|<button|data-sous-ouvrir|aria-haspopup|chevron/.test(blocB) && /aria-disabled="true"/.test(blocB) && /data-bientot-badge/.test(blocB) && /tr\('equipe\.bientot\.badge'\)/.test(blocB),
    'B2 une rangée « Bientôt » : un div inerte (ni bouton, ni onClick, ni panneau, ni chevron), aria-disabled, badge traduit', blocB.slice(0, 200));
  const iL = reg.indexOf('const ligne = (it) => {');
  dit(iL >= 0 && iB > iL && iB < reg.indexOf("const ouvre = it.type === 'panneau';", iL), 'B2 la branche « Bientôt » passe AVANT le bouton de la rangée');
  // B3 — aucun panneau (29 déc., vague 2 : la liste lue est `groupesTous` depuis reglages-vinted, « panneaux lus dans toutes les rangées » ; même règle `!it.bientot`)
  dit(/const panneaux = \[\.\.\.groupes(?:Tous)?\.flatMap\(\(g\) => g\.items\.filter\(\(it\) => it\.type === 'panneau' && !it\.bientot\)\)/.test(reg), 'B3 une rangée « Bientôt » n’ouvre aucun panneau (lien ?reglage=, recherche)');
  // B4 — la porte
  const porte = corps(app, 'function PorteEquipe(props) {');
  const fermee = corps(app, 'function PorteEquipeFermee(');
  dit(/return modeEquipeOuvert\(\) \? <PorteEquipeOuverte \{\.\.\.props\}\/> : <PorteEquipeFermee \{\.\.\.props\}\/>;/.test(porte) && /import \{ modeEquipeOuvert \} from '\.\/modeEquipe\.js';/.test(app), 'B4 la porte de l’aide suit le drapeau', porte.slice(0, 200));
  dit(!!fermee && !/lireEquipe|actionEquipe|ColisEquipe|InvitationsEquipe|EquipeSansAcces|mode=equipe|lireVueEquipe/.test(fermee) && /return children;/.test(fermee) && /prechargerDemarrage\(\)/.test(fermee),
    'B4 porte fermée : ni lecture de l’équipe, ni invitations, ni colis d’un vendeur — SA boutique', fermee.slice(0, 300));
  dit(/membreDe: \[\]/.test(fermee) && /cleCacheEquipe\(uid\)/.test(fermee), 'B4 porte fermée : le cache de l’appareil dit « sa boutique » (ouverture instantanée)');
  // B5 — la fiche d'aide, EXÉCUTÉE
  const A = await import(pathToFileURL(path.join(tmp, 'src/aideFiches.js')).href);
  const ids = A.fichesPour({ vend: 'sneakers', mode: 'complet' }).map((f) => f.id);
  const brut = A.FICHES_AIDE.find((f) => f.id === 'reglages-equipe');
  dit(!!brut && brut.bientot === 'equipe' && !ids.includes('reglages-equipe') && ids.length > 30, 'B5 la fiche « Inviter un aide » se tait (gardée, marquée `bientot`)', ids.includes('reglages-equipe') ? 'montrée' : String(ids.length));
  // B6 — rien de supprimé
  const restent = ['function EquipeSetting(', 'function InvitationsEquipe(', 'function PorteEquipeOuverte(', 'async function lireEquipe(', 'async function actionEquipe('];
  // (28 déc., decoupe) InvitationsEquipe est sortie d'App.jsx dans src/ecrans/EcransRares.jsx (chargée à la demande) : lue aussi.
  const lireSi = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };
  const tout = reg + app + fs.readFileSync(path.join(racine, 'src/ecrans/Equipe.jsx'), 'utf8') + lireSi('src/ecrans/EcransRares.jsx');
  const manquent = restent.filter((x) => !tout.includes(x)).concat(/export function ColisEquipe\(|function ColisEquipe\(/.test(tout) ? [] : ['ColisEquipe']);
  dit(manquent.length === 0 && fs.existsSync(path.join(racine, 'supabase/migrations/016-equipe.sql')), 'B6 le code du mode équipe est gardé entier (le rouvrir = un drapeau)', manquent.join(', '));
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
}

(async () => {
  if (PROUVE) {
    let vues = 0;
    for (const nom of Object.keys(MUTATIONS)) {
      const r = spawnSync(process.execPath, [__filename, `--mutation=${nom}`], { encoding: 'utf8' });
      const vue = r.status === 0;
      if (vue) vues++;
      console.log(`${vue ? '✅' : '❌'} mutation « ${nom} » ${vue ? 'vue (rouge)' : 'PASSE : le contrôle ne la voit pas'}`);
    }
    const n = Object.keys(MUTATIONS).length;
    console.log(`\n${vues === n ? '✅' : '❌'} audit-equipe-bientot --prouve : ${vues}/${n} mutations vues`);
    process.exit(vues === n ? 0 : 1);
  }
  let racine = R, tmpArbre = null;
  if (MUT) {
    const m = MUTATIONS[MUT];
    if (!m) { console.log(`❌ mutation inconnue « ${MUT} »`); process.exit(2); }
    tmpArbre = fs.mkdtempSync(path.join(os.tmpdir(), 'equipe-bientot-mut-'));
    for (const f of FICHIERS.concat(['src/ecrans/Equipe.jsx', 'src/ecrans/EcransRares.jsx'])) { fs.mkdirSync(path.dirname(path.join(tmpArbre, f)), { recursive: true }); fs.copyFileSync(path.join(R, f), path.join(tmpArbre, f)); }
    const p = path.join(tmpArbre, m[0]), avant = fs.readFileSync(p, 'utf8'), apres = m[1](avant);
    if (apres === avant) { console.log(`❌ la mutation « ${MUT} » ne s’applique plus (texte introuvable)`); process.exit(2); }
    fs.writeFileSync(p, apres);
    racine = tmpArbre;
  }
  await juger(racine);
  if (tmpArbre) try { fs.rmSync(tmpArbre, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ko ? '❌' : '✅'} audit-equipe-bientot${MUT ? ` (mutation ${MUT})` : ''} : ${ok} ✅ · ${ko} ❌`);
  // Sous mutation : sortie 0 si la mutation est VUE (au moins un rouge), 1 sinon.
  if (MUT) process.exit(ko ? 0 : 1);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
