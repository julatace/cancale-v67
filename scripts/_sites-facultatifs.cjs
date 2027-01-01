#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LEBONCOIN ET VESTIAIRE, ACCÈS FACULTATIFS (23 déc., train ext 18, 5.793 `lbcvcoptionnel`)
//  Le manifeste de Chrome (et du Web Store) ne déclare plus ni l'accès ni les scripts de page de Leboncoin et de Vestiaire :
//  `SCRIPTS_SITES` de background.js (<sites-facultatifs-regle>) les enregistre à la demande, une fois l'accès accordé.
//  Ce module relit cette liste — JAMAIS recopiée à la main — pour ceux qui ont besoin du manifeste COMPLET :
//   · les paquets Orion, Firefox, Safari (scripts/zip-extension.cjs) : leur manifeste garde ces blocs déclarés et l'accès
//     obligatoire (Orion n'a ni `chrome.permissions` ni `chrome.scripting` ; Firefox et Safari posent compat-firefox.js
//     devant chaque script du manifeste) ;
//   · les contrôles qui jugent « ce qui tourne sur leboncoin.fr / vestiairecollective.com » (scripts/tests/orion-*.py,
//     audits) : `manifesteComplet()` = le manifeste d'avant la 5.793, bloc pour bloc, à la même place.
//  `node scripts/_sites-facultatifs.cjs --manifeste-complet` écrit le manifeste complet sur la sortie (JSON).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
// L'accès, et la place qu'il avait dans `host_permissions` (après tel hôte) — la forme que l'Orion de Julien a installée.
// (29 déc.) `*.amazonaws.com` n'est plus obligatoire dans le manifeste commun (les seaux exacts des bordereaux Vinted le
//  remplacent) ; il part AVEC Vestiaire. Orion, Firefox, Safari le gardent obligatoire, à sa place d'avant (après vinted.net).
const HOTES_SITES = [
  { site: 'vestiaire', hote: 'https://*.amazonaws.com/*', apres: 'https://*.vinted.net/*' },
  { site: 'leboncoin', hote: 'https://*.leboncoin.fr/*', apres: 'https://*.amazonaws.com/*' },
  { site: 'vestiaire', hote: 'https://*.vestiairecollective.com/*', apres: 'https://vrm.center/*' },
];
function lireScriptsSites(bg) {
  const src = typeof bg === 'string' ? bg : fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
  const m = /= \[ *\/\/ <scripts-sites>[^\n]*\n([\s\S]*?)\n\]; *\/\/ <\/scripts-sites>/.exec(src);
  if (!m) return null;
  return JSON.parse('[' + m[1] + ']');
}
// (28 déc., `panneaudemande`) Les fichiers du panneau OUVERT (`FICHIERS_PANNEAU`, background.js <fichiers-panneau>) ne sont plus
//  déclarés pour Chrome : vrm-panneau-charge.js les fait injecter au premier besoin. Orion (pas de `chrome.scripting`), Firefox et
//  Safari les gardent DÉCLARÉS, chacun à SA place d'avant (le fichier qui le suivait) : leur manifeste reste celui d'avant.
function lireFichiersPanneau(bg) {
  const src = typeof bg === 'string' ? bg : fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
  const m = /^const FICHIERS_PANNEAU = (\[[^\n]*?\]); *\/\/ <fichiers-panneau>/m.exec(src);
  return m ? JSON.parse(m[1]) : null;
}
const PLACES_PANNEAU = { 'vrm-depot.js': 'vrm-publier.js', 'vrm-tuto.js': 'vrm-panneau-charge.js' };   // les autres : devant vrm-offres.js
function avecPanneauDeclare(man, fichiers) {
  const m = JSON.parse(JSON.stringify(man));
  const l = Array.isArray(fichiers) ? fichiers : [];
  for (const c of m.content_scripts || []) {
    const js = c.js || [];
    if (!js.includes('vrm-panneau-charge.js')) continue;
    for (const f of l) {
      if (js.includes(f)) continue;
      const i = js.indexOf(PLACES_PANNEAU[f] || 'vrm-offres.js');
      js.splice(i >= 0 ? i : js.indexOf('vrm-panneau-charge.js'), 0, f);
    }
  }
  return m;
}
const cle = (c) => JSON.stringify([c.js, c.run_at || 'document_idle', c.world || null, !!c.all_frames]);
// Le manifeste avec les blocs de ces sites déclarés et l'accès obligatoire, comme avant la 5.793 :
//  · un bloc découpé (le panneau, mêmes fichiers que le bloc Vinted) rejoint le bloc Vinted, ses sites à la fin ;
//  · les autres blocs reprennent leur place, juste après le retour OAuth (oauth-retour.js) ;
//  · l'accès sort de `optional_host_permissions` et reprend sa place dans `host_permissions`.
function manifesteAvecSites(man, defs, panneau) {
  // (28 déc.) les fichiers du panneau, déclarés à leur place (sans liste donnée : celle de background.js de l'extension).
  const fp = panneau !== undefined ? panneau : (() => { try { return lireFichiersPanneau(); } catch (_) { return null; } })();
  return avecPanneauDeclare(manifesteAvecSitesSeuls(man, defs), fp);
}
function manifesteAvecSitesSeuls(man, defs) {
  const m = JSON.parse(JSON.stringify(man));
  const l = Array.isArray(defs) ? defs : [];
  if (!l.length) return m;
  const blocs = m.content_scripts || (m.content_scripts = []);
  const neufs = [];
  for (const d of l) {
    const b = { matches: d.matches.slice(), js: d.js.slice(), run_at: d.run_at };
    if (d.world) b.world = d.world;
    b.all_frames = !!d.all_frames;
    const meme = blocs.find((c) => !neufs.includes(c) && cle(c) === cle(b) && !c.matches.some((h) => b.matches.includes(h)));
    if (meme) { for (const h of b.matches) meme.matches.push(h); continue; }
    neufs.push(b);
  }
  const iOauth = blocs.findIndex((c) => (c.js || []).includes('oauth-retour.js'));
  blocs.splice(iOauth >= 0 ? iOauth + 1 : blocs.length, 0, ...neufs);
  const sites = new Set(l.map((d) => d.site));
  const hp = m.host_permissions || (m.host_permissions = []);
  for (const h of HOTES_SITES.filter((x) => sites.has(x.site))) {
    if (hp.includes(h.hote)) continue;
    const i = hp.indexOf(h.apres);
    hp.splice(i >= 0 ? i + 1 : hp.length, 0, h.hote);
  }
  // L'accès large rendu obligatoire couvre les seaux exacts des bordereaux Vinted : le manifeste redevient celui d'avant.
  if (hp.includes('https://*.amazonaws.com/*')) m.host_permissions = hp.filter((h) => !/^https:\/\/[^*/]+\.amazonaws\.com\/\*$/.test(h));
  if (Array.isArray(m.optional_host_permissions)) {
    const hotes = new Set(HOTES_SITES.filter((x) => sites.has(x.site)).map((x) => x.hote));
    m.optional_host_permissions = m.optional_host_permissions.filter((h) => !hotes.has(h));
  }
  return m;
}
function manifesteComplet(racineExt = EXT) {
  const man = JSON.parse(fs.readFileSync(path.join(racineExt, 'manifest.json'), 'utf8'));
  const bg = fs.readFileSync(path.join(racineExt, 'background.js'), 'utf8');
  return manifesteAvecSites(man, lireScriptsSites(bg) || [], lireFichiersPanneau(bg));
}
module.exports = { HOTES_SITES, lireScriptsSites, manifesteAvecSites, manifesteComplet, lireFichiersPanneau, avecPanneauDeclare, PLACES_PANNEAU };
if (require.main === module && process.argv.includes('--manifeste-complet')) {
  const i = process.argv.indexOf('--ext');
  process.stdout.write(JSON.stringify(manifesteComplet(i > 0 ? path.resolve(process.argv[i + 1]) : EXT), null, 2) + '\n');
}
