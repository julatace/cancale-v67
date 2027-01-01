#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE PANNEAU À LA DEMANDE » (28 déc., `panneaudemande`)
//  Constat du 27 déc. : 4,2 Mo injectés dans CHAQUE page Vinted, panneau ouvert ou non. Les fichiers qui ne servent qu'au
//  panneau OUVERT (`FICHIERS_PANNEAU`, background.js <fichiers-panneau>) sont injectés au premier besoin par le fond.
//   A1 le manifeste de Chrome ne déclare AUCUN fichier du panneau ; le chargeur est devant vrm-badge.js
//   A2 les blocs Leboncoin / Vestiaire (<scripts-sites>) non plus ; chargeur devant vrm-badge.js
//   A3 Orion, Firefox, Safari : chaque fichier du panneau reste DÉCLARÉ, devant le chargeur (scripts/_sites-facultatifs.cjs)
//   A4 le poids injecté dans chaque page Vinted ne dépasse pas le budget (mesuré le 28 déc. + 10 %) ; le chargeur ≤ 4 Ko
//   A5 le chargeur sait quand le panneau est complet : chaque global posé par un fichier du panneau est attendu, et rien d'autre
//   A6 aucun script toujours injecté (hors vrm-badge.js) ne lit un global du panneau ; un fichier du panneau ne pose rien au chargement
//      que son global (aucun écouteur, aucune minuterie, aucun message hors de ses fonctions)
//   A7 vrm-badge.js : le panneau n'est composé qu'avec ses fichiers (garde dans `rendre`), le lien de l'app attend ses fichiers,
//      les vues faites sans eux sont refaites ; la demande ne part QUE de `chargerPanneau9`, appelé au geste ou à l'ouverture
//   A8 le fond : `chargerPanneau` injecte FICHIERS_PANNEAU (fichiers du paquet, jamais `code`), dans CET onglet et CE cadre ;
//      chaque fichier existe
//  Le comportement RÉEL (rien d'injecté sans geste, une fois à l'ouverture, rien à la 2e) : scripts/bancs/panneau-a-la-demande.cjs.
//  `--ext <dossier>` : une autre extension (l'arbre d'avant ⇒ rouge) ; `--mutation` : chaque règle réaffaiblie ⇒ rouge.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const args = process.argv.slice(2), iE = args.indexOf('--ext');
const EXT = iE >= 0 ? path.resolve(args[iE + 1]) : path.join(__dirname, '..', 'vinted-sync-extension');
const SF = require('./_sites-facultatifs.cjs');
// Mesuré le 28 déc. (5.818.0, 19 fichiers, 3 918 447 octets) : le budget est la mesure + 10 %.
const BUDGET_OCTETS = Math.round(3918447 * 1.10);
const CHARGEUR_MAX = 4096;

const M = {
  a1: ['manifest.json', '        "vrm-panneau-charge.js",\n', '        "vrm-panneau-charge.js",\n        "vrm-gestion.js",\n'],
  a1b: ['manifest.json', '        "vrm-panneau-charge.js",\n', ''],
  a2: ['background.js', '"site": "leboncoin", "matches": ["https://*.leboncoin.fr/*"], "js": ["vrm-ui.js", "vrm-mots.js", "vrm-publier.js",', '"site": "leboncoin", "matches": ["https://*.leboncoin.fr/*"], "js": ["vrm-ui.js", "vrm-mots.js", "vrm-pages.js", "vrm-publier.js",'],
  a4: ['vrm-panneau-charge.js', '  globalThis.VRM_PANNEAU_CHARGE = Object.freeze({ pret, charger });\n', '  globalThis.VRM_PANNEAU_CHARGE = Object.freeze({ pret, charger });\n' + '//'.padEnd(5000, '-') + '\n'],
  a5: ['vrm-panneau-charge.js', '\n    && globalThis.VRM_BADGE_CSS && globalThis.VRM_PILULE);', '\n    && globalThis.VRM_BADGE_CSS);'],   // (31 déc.) le texte d'avant ne se trouvait plus (VRM_PILULE ajouté)
  a6: ['vrm-capte.js', "const nomChamp = (k) => {", "const nomChamp = (k) => { void globalThis.VRM_GESTION;"],
  a6b: ['vrm-gestion.js', "  if (globalThis.VRM_GESTION) return;\n", "  if (globalThis.VRM_GESTION) return;\n  setTimeout(() => {}, 0);\n"],
  a7: ['vrm-badge.js', "    if (!panneauPret()) { carteARefaire = true;", "    if (false) { carteARefaire = true;"],
  a7b: ['vrm-badge.js', "  if (lienPanneau) quandPanneau9(() => {", "  if (lienPanneau) (() => {"],
  a7c: ['vrm-badge.js', "if (_cloudV === null) _cloudV = undefined;", ''],   // (31 déc.) l'onglet E-mails parti dans l'app : la vue Cloud porte la règle
  a7d: ['vrm-badge.js', "  const quandPanneau9 = (fn) =>", "  try { chargerPanneau9(); } catch (_) {}\n  const quandPanneau9 = (fn) =>"],
  a8: ['background.js', "files: FICHIERS_PANNEAU });", "files: FICHIERS_PANNEAU.slice(1) });"],
  a8b: ['background.js', "frameIds: [cadre] }", "allFrames: true }"],
};
if (args.includes('--mutation')) {
  let rates = 0;
  for (const [k, [f, a, b]] of Object.entries(M)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'panneau-demande-'));
    try {
      for (const x of fs.readdirSync(EXT)) if (/\.(js|json)$/.test(x)) fs.symlinkSync(path.join(EXT, x), path.join(d, x));
      const s = fs.readFileSync(path.join(EXT, f), 'utf8'); if (s.split(a).length !== 2) { console.log(`❌ ${k} : règle introuvable`); rates++; continue; }
      fs.unlinkSync(path.join(d, f)); fs.writeFileSync(path.join(d, f), s.replace(a, () => b));
      let rouge = false; try { execFileSync(process.execPath, [__filename, '--ext', d], { stdio: 'pipe', timeout: 120000 }); } catch (e) { rouge = e.status === 1; }
      console.log(`${rouge ? '✅' : '❌'} mutation ${k} (${f}) ⇒ ${rouge ? 'rouge' : 'VERT (la règle ne mord pas)'}`); if (!rouge) rates++;
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) sans effet` : '\n✅ chaque règle mord');
  process.exit(rates ? 1 : 0);
}

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + String(det).slice(0, 300) : ''}`); } };
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
// Les commentaires de ligne seulement (un `/*` vit dans les adresses `https://*.vinted.fr/*` : jamais pris pour un commentaire).
const sansCommentaires = (s) => s.replace(/^[ \t]*\/\/[^\n]*$/gm, '').replace(/([;{}),])[ \t]+\/\/[^\n]*/g, '$1');
const bg = lire('background.js'), badge = lire('vrm-badge.js'), chargeur = lire('vrm-panneau-charge.js');
let man = {}; try { man = JSON.parse(lire('manifest.json')); } catch (_) {}
const PANNEAU = SF.lireFichiersPanneau(bg) || [];
dit(PANNEAU.length >= 10, 'la liste <fichiers-panneau> est lue dans background.js', PANNEAU.length);

// A1 / A2
const blocPanneau = (l) => (l || []).filter((c) => (c.js || []).includes('vrm-badge.js'));
const juge = (nom, blocs, tous) => {
  const declares = (tous || []).flatMap((c) => c.js || []).filter((f) => PANNEAU.includes(f));
  dit(!declares.length, `${nom} : aucun fichier du panneau déclaré`, [...new Set(declares)].join(', '));
  dit(blocs.length > 0 && blocs.every((c) => { const i = c.js.indexOf('vrm-panneau-charge.js'); return i >= 0 && i < c.js.indexOf('vrm-badge.js'); }), `${nom} : le chargeur est devant vrm-badge.js`);
};
juge('A1 manifeste (Chrome, Web Store)', blocPanneau(man.content_scripts), man.content_scripts);
const sites = SF.lireScriptsSites(bg) || [];
juge('A2 <scripts-sites> (Leboncoin, Vestiaire)', blocPanneau(sites), sites);
// A3
{
  const decl = SF.manifesteAvecSites(man, sites, PANNEAU);
  const b = blocPanneau(decl.content_scripts);
  dit(b.length > 0 && b.every((c) => PANNEAU.every((f) => { const i = c.js.indexOf(f); return i >= 0 && i < c.js.indexOf('vrm-panneau-charge.js'); })), 'A3 Orion, Firefox, Safari : chaque fichier du panneau reste déclaré, devant le chargeur');
  const z = lire('../scripts/zip-extension.cjs') || fs.readFileSync(path.join(__dirname, 'zip-extension.cjs'), 'utf8');
  dit(/manifesteAvecSites\(m, defs, panneau\)/.test(z) && /lireFichiersPanneau\(bg\)/.test(z), 'A3 scripts/zip-extension.cjs passe la liste du panneau aux paquets déclarés');
}
// A4
{
  const vinted = new Set();
  for (const c of man.content_scripts || []) if ((c.matches || []).some((h) => /vinted\.fr/.test(h))) for (const f of c.js || []) vinted.add(f);
  const octets = [...vinted].reduce((s, f) => { try { return s + fs.statSync(path.join(EXT, f)).size; } catch (_) { return s; } }, 0);
  // (1er janv. 2027) vrm-bilan.js ne montre plus rien sur Vinted depuis le 29 déc. (c'est le robot qui parle) : il n'y est plus chargé ; l'outil le reçoit par son propre enregistrement.
  dit(![...vinted].some((f) => /vrm-bilan\.js$/.test(f)), 'A4 vrm-bilan.js, muet sur Vinted, n’est pas chargé sur ses pages');
  dit(octets > 0 && octets <= BUDGET_OCTETS, `A4 injecté dans chaque page Vinted : ${octets} octets, ${vinted.size} fichiers (budget ${BUDGET_OCTETS})`);
  dit(chargeur.length > 0 && Buffer.byteLength(chargeur) <= CHARGEUR_MAX, `A4 le chargeur pèse ${Buffer.byteLength(chargeur)} octets (≤ ${CHARGEUR_MAX})`);
}
// A5 : les globaux posés par les fichiers du panneau = ceux qu'attend le chargeur
// Un `var` à la racine est un global du monde isolé — compté seulement si le fichier ne pose rien sur `globalThis` (ex. vrm-gestion-regles.js).
const globauxDe = (src) => { const s = new Set(); for (const m of sansCommentaires(src).matchAll(/(?:globalThis|G)\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) s.add(m[1]); if (!s.size) for (const m of src.matchAll(/^var ([A-Za-z_$][\w$]*) = /gm)) s.add(m[1]); return s; };
{
  const poses = new Set(); for (const f of PANNEAU) for (const g of globauxDe(lire(f))) poses.add(g);
  const bloc = (/<panneau-modules>[^\n]*\n([\s\S]*?)\/\/ <\/panneau-modules>/.exec(chargeur) || [])[1] || '';
  const attendus = new Set([...bloc.matchAll(/globalThis\.([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  const manque = [...poses].filter((g) => !attendus.has(g)), deTrop = [...attendus].filter((g) => !poses.has(g));
  dit(attendus.size > 0 && !manque.length && !deTrop.length, `A5 le chargeur attend chaque global du panneau (${attendus.size}), et rien d'autre`, JSON.stringify({ manque, deTrop }));
  // A6
  const toujours = new Set(); for (const c of [...(man.content_scripts || []), ...sites]) for (const f of c.js || []) toujours.add(f);
  const lisent = [];
  for (const f of toujours) { if (f === 'vrm-badge.js' || f === 'vrm-panneau-charge.js') continue; const s = sansCommentaires(lire(f)); for (const g of poses) if (new RegExp('\\b' + g.replace(/\$/g, '\\$') + '\\b').test(s)) lisent.push(f + ' → ' + g); }
  dit(!lisent.length, 'A6 aucun script toujours injecté (hors vrm-badge.js) ne lit un global du panneau', lisent.join(', '));
  const actifs = [];
  for (const f of PANNEAU) {
    const s = sansCommentaires(lire(f));
    // une ligne exécutée au chargement : à 2 espaces dans l'IIFE (ou à la racine), qui appelle une API de la page ou du navigateur
    for (const l of s.split('\n')) if (/^ {0,2}(?:[\w$.]+\.)?(?:addEventListener|setInterval|setTimeout|requestAnimationFrame|chrome\.runtime\.sendMessage|chrome\.storage\.[\w.]+|new MutationObserver|document\.(?:body|documentElement)\.append)/.test(l)) actifs.push(f + ' : ' + l.trim().slice(0, 80));
  }
  dit(!actifs.length, 'A6 un fichier du panneau ne pose rien au chargement (ni écouteur, ni minuterie, ni message)', actifs.join(' | '));
}
// A7
{
  const s = sansCommentaires(badge);
  const r = /function rendre\(\) \{([\s\S]*?)\n  \}/.exec(s); const corps = r ? r[1] : '';
  const iGarde = corps.indexOf('if (!panneauPret()) {'), iCompose = corps.indexOf('rendreCarte();');
  dit(iGarde >= 0 && iCompose > iGarde && /if \(!panneauPret\(\)\) \{[^\n]*\} else\s*\n\s*if \(carteFaite/.test(corps), 'A7 `rendre` : sans ses fichiers, le panneau n’est pas composé (garde avant `rendreCarte`)');
  dit(/carte\.style\.visibility = 'hidden'/.test(corps) && /chargerPanneau9\(\)/.test(corps), 'A7 ouvert sans ses fichiers : caché le temps qu’ils arrivent, demandés');
  dit(/if \(lienPanneau\) quandPanneau9\(\(\) => \{/.test(s), 'A7 le lien de l’app (Déposer…) attend les fichiers du panneau');
  const vues = ['_depotV', '_vracV', '_parrainV', '_cloudV', '_formMo6'];
  dit(vues.every((v) => s.includes(`if (${v} === null) ${v} = undefined;`)), 'A7 les vues faites sans leur fichier sont refaites à son arrivée', vues.filter((v) => !s.includes(`if (${v} === null) ${v} = undefined;`)).join(', '));
  dit(/const panneauPret = \(\) => !PC9 \|\| panneauRate9 \|\| PC9\.pret\(\);/.test(s) && /if \(!ok \|\| !PC9\.pret\(\)\) panneauRate9 = true;/.test(s), 'A7 un refus du fond ne laisse jamais le panneau caché (composé avec ce qu’il a)');
  // La demande ne part que de `chargerPanneau9` ; lui n'est appelé qu'à l'ouverture (rendre), au geste (écouteurs du logo) ou par le lien.
  const appelsCharger = (s.match(/PC9\.charger\(/g) || []).length;
  const appels = s.split('\n').filter((l) => /chargerPanneau9\(\)/.test(l) && !/function chargerPanneau9\(\)/.test(l));
  const permis = appels.every((l) => /carte\.style\.visibility = 'hidden'/.test(l) || /for \(const t of \['pointerenter', 'pointerdown', 'focusin'\]\) hote\.addEventListener/.test(l) || /const quandPanneau9 = \(fn\) => \{ if \(panneauPret\(\)\) fn\(\); else chargerPanneau9\(\)\.then\(fn\); \};/.test(l));
  dit(appelsCharger === 1 && appels.length === 3 && permis, 'A7 la demande ne part qu’à l’ouverture, au geste sur le logo, ou par le lien de l’app', JSON.stringify({ appelsCharger, appels: appels.map((l) => l.trim().slice(0, 90)) }));
  dit((chargeur.match(/chrome\.runtime\.sendMessage\(/g) || []).length === 1 && /function charger\(\)/.test(chargeur) && !/charger\(\);?\s*\n\s*globalThis\.VRM_PANNEAU_CHARGE/.test(chargeur) && !/^\s*charger\(\)/m.test(sansCommentaires(chargeur).replace(/function charger\(\)[\s\S]*?\n  \}/, '')), 'A7 le chargeur ne demande rien de lui-même (seulement quand on l’appelle)');
}
// A8
{
  const s = sansCommentaires(bg);
  dit(/msg\.from === 'vrm-badge' && msg\.action === 'chargerPanneau'\) \{ chargerPanneauOnglet\(sender\)/.test(s), 'A8 le fond répond à `chargerPanneau`');
  const f = (/async function chargerPanneauOnglet\(sender\) \{([\s\S]*?)\n\}/.exec(s) || [])[1] || '';
  dit(/executeScript\(\{ target: \{ tabId, frameIds: \[cadre\] \}, files: FICHIERS_PANNEAU \}\)/.test(f) && /const cadre = Number\(sender\.frameId\) \|\| 0;/.test(f) && !/executeScript\(\{(?:[^}]|\}(?!\)))*\b(?:code|func)\s*:/.test(f), 'A8 FICHIERS_PANNEAU injectés dans CET onglet, CE cadre — fichiers du paquet, jamais de code');
  dit(PANNEAU.every((x) => fs.existsSync(path.join(EXT, x))), 'A8 chaque fichier du panneau existe dans l’extension', PANNEAU.filter((x) => !fs.existsSync(path.join(EXT, x))).join(', '));
}
console.log(`\n${ko ? '❌' : '✅'} panneau à la demande : ${ok} ✅ · ${ko} ❌`);
process.exit(ko ? 1 : 0);
