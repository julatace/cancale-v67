#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ENVOI PARESSEUX DE `main` (17 déc. 2026, égress)
// ══════════════════════════════════════════════════════════════════════════════
// Mesuré en base (lecture seule) : l'iPhone réécrivait la ligne `main` (668 Ko) une vingtaine de fois par heure pour un
// changement d'onglet (`vrm_reprise_ecrans`) ou une publication refaite dont seule l'heure `at` bougeait.
//   P  la règle EXÉCUTÉE (src/envoiParesseux.js) ;
//   B  le branchement dans `save` (App.jsx) : un changement paresseux ne déclenche PAS `cloudPush`, il est planifié
//      (au plus un envoi par pause), la fermeture l'envoie, et le geste reste dans la file d'envoi (rien n'est perdu) ;
//   M  mutations : chaque affaiblissement de la règle doit rendre l'audit rouge.
// Usage : node scripts/audit-envoi-paresseux.cjs
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function juger({ regle, app }) {
  const ko = [], ok = [];
  const dit = (c, m) => (c ? ok : ko).push(m);
  let P = {};
  try { P = await import(pathToFileURL(regle).href + '?t=' + Math.random()); } catch (_) { P = {}; }
  const f = typeof P.changementParesseux === 'function' ? P.changementParesseux : () => false;
  // ── P : la règle ──
  const pub = (at, extra) => JSON.stringify(Object.assign({ at, mois: { '2026-12': 1016 }, n: 3 }, extra || {}));
  dit(f('vrm_reprise_ecrans', '{"ecran":{"tab":"stock","at":1}}', { ecran: { tab: 'ventes', at: 2 } }) === true, 'P1 la reprise des écrans (changement d’onglet) ne part pas seule');
  dit(f('vrm_benefice_jours', pub(1000), JSON.parse(pub(2000))) === true, 'P2 une publication dont SEULE l’heure change ne part pas seule');
  dit(f('vrm_benefice_jours', pub(1000), JSON.parse(pub(2000, { n: 4 }))) === false, 'P3 un vrai changement de contenu part (n 3 → 4)');
  dit(f('vrm_benefice_jours', null, JSON.parse(pub(2000))) === false, 'P4 une valeur NOUVELLE (rien avant) part');
  dit(f('vinted_buyprice_by_num', '{"12":30}', { 12: 35 }) === false, 'P5 un prix d’achat changé part (pas de champ `at`)');
  dit(f('vinted_buyprice_by_num', '{"12":30,"at":1}', { 12: 35, at: 2 }) === false, 'P6 l’heure ET le contenu changent ⇒ part');
  dit(f('vrm_benefice_jours', JSON.stringify({ at: 1, b: 1, a: 2 }), { a: 2, b: 1, at: 5 }) === true, 'P7 l’ordre des clés ne compte pas (JSON stable)');
  dit(f('vrm_benefice_jours', JSON.stringify({ at: 1, d: { at: 1, x: 1 } }), { at: 2, d: { at: 2, x: 1 } }) === false, 'P8 seule l’heure du PREMIER niveau est ignorée');
  dit(Number.isFinite(P.PAUSE_PARESSEUSE_MS) && P.PAUSE_PARESSEUSE_MS >= 5 * 60000 && P.PAUSE_PARESSEUSE_MS <= 15 * 60000, 'P9 la pause paresseuse est de 5 à 15 min');
  // ── B : le branchement ──
  const a = sansCommentaires(fs.readFileSync(app, 'utf8'));
  dit(/import\s*\{[^}]*changementParesseux[^}]*\}\s*from\s*["']\.\/envoiParesseux\.js["']/.test(a), 'B1 App.jsx importe la règle (une seule règle, un seul propriétaire)');
  dit(/if\s*\(SYNC_KEYS\.includes\(k\)\)\s*\{\s*if\s*\(changementParesseux\(k,\s*avantTxt,\s*r\.v\)\)\s*planifierEnvoiParesseux\(\);\s*else\s*cloudPush\(\);\s*\}/.test(a), 'B2 save : un changement paresseux est PLANIFIÉ, un vrai part tout de suite');
  dit(/const planifierEnvoiParesseux = \(\) => \{\s*if \(_paresseuxT\) return;\s*_paresseuxT = setTimeout\(\(\) => \{\s*_paresseuxT = null;\s*cloudPush\(\);\s*\},\s*PAUSE_PARESSEUSE_MS\);\s*\};/.test(a), 'B3 au plus UN envoi paresseux par pause');
  const vf = /const viderAvantFermeture = \(\) => \{([\s\S]*?)\n\};/.exec(a);
  dit(!!vf && /if \(_paresseuxT\) \{ clearTimeout\(_paresseuxT\); _paresseuxT = null; try \{ cloudPush\(\); \}/.test(vf[1]), 'B4 la fermeture de l’app envoie ce qui attendait');
  dit(/if \(owner && SYNC_KEYS\.includes\(k\) && !HORS_FILE\.includes\(k\) && \(txt !== avantTxt \|\| enFile\(k\)\)\) \{[\s\S]{0,200}noterSaisie\(/.test(a), 'B5 le changement reste noté dans la file d’envoi (rien n’est perdu)');
  return { ok, ko };
}

const MUTATIONS = [
  ['la reprise des écrans redevient un envoi immédiat', { regle: (t) => t.replace("export const CLES_TOUJOURS_PARESSEUSES = ['vrm_reprise_ecrans'];", 'export const CLES_TOUJOURS_PARESSEUSES = [];') }],
  ['tout changement devient paresseux', { regle: (t) => t.replace('export function changementParesseux(k, avant, apres) {', 'export function changementParesseux(k, avant, apres) { return true;') }],
  ['l’heure n’est plus retirée de la comparaison', { regle: (t) => t.replace('const o = { ...v }; delete o.at; return o;', 'return v;') }],
  ['save ne regarde plus la règle', { app: (t) => t.replace('if (changementParesseux(k, avantTxt, r.v)) planifierEnvoiParesseux(); else cloudPush();', 'cloudPush();') }],
  ['la fermeture oublie l’envoi en attente', { app: (t) => t.replace('if (_paresseuxT) { clearTimeout(_paresseuxT); _paresseuxT = null; try { cloudPush(); } catch (_) {} }', '') }],
  ['un minuteur par changement (pas de plafond)', { app: (t) => t.replace('const planifierEnvoiParesseux = () => { if (_paresseuxT) return;', 'const planifierEnvoiParesseux = () => {') }],
];

(async () => {
  const fichiers = { regle: path.join(RACINE, 'src/envoiParesseux.js'), app: path.join(RACINE, 'src/App.jsx') };
  const { ok, ko } = await juger(fichiers);
  for (const m of ok) console.log('OK  ' + m);
  for (const m of ko) console.log('KO  ' + m);
  let mutKo = 0;
  if (!ko.length) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'paresseux-'));
    for (const [nom, mods] of MUTATIONS) {
      const f2 = {};
      for (const [cle, src] of Object.entries(fichiers)) {
        const t = fs.readFileSync(src, 'utf8');
        const t2 = mods[cle] ? mods[cle](t) : t;
        if (mods[cle] && t2 === t) { console.log(`KO  mutation « ${nom} » : le motif n’existe plus`); mutKo++; }
        const dest = path.join(tmp, cle + '-' + Math.random().toString(36).slice(2) + (cle === 'regle' ? '.mjs' : '.jsx'));
        fs.writeFileSync(dest, t2); f2[cle] = dest;
      }
      const r = await juger(f2);
      if (r.ko.length) console.log(`OK  mutation « ${nom} » ⇒ rouge (${r.ko[0]})`);
      else { console.log(`KO  mutation « ${nom} » ⇒ reste vert`); mutKo++; }
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`\n${ok.length} OK, ${ko.length + mutKo} KO`);
  process.exit(ko.length + mutKo ? 1 : 0);
})();
