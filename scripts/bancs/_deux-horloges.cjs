// ════════════════════════════════════════════════════════════════════════════
//  DEUX HORLOGES (31 déc.) — un banc qui parle de « ce mois », de « cette année » ou d'un délai en jours se joue DEUX fois :
//    · un jour ordinaire (29 déc. 2026, 14 h 30 à Paris) ; · la nuit du 1er janvier 2027, 0 h 30 à Paris (23 h 30 la VEILLE en UTC).
//  Avant : à l'heure de la machine, donc rouge la nuit du 31 déc. sans défaut de l'app, et muet sur ce que l'app dit cette nuit-là.
//  À poser en PREMIÈRE ligne du banc : `require('./_deux-horloges.cjs')(__filename);` — le banc se relance lui-même sous
//  _horloge-fausse.cjs (node et la page ont la même heure, qui avance), à l'heure de Paris comme le téléphone de Julien, et sort en
//  erreur si UNE passe est rouge. `FAUSSE_HEURE=…` posée à la main ⇒ cette heure seule. `NOUVEL_AN` vaut '1' dans la 2ᵉ passe.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const PASSES = [['jour ordinaire', '2026-12-29T14:30:00+01:00', ''], ['1er janvier, 0 h 30', '2027-01-01T00:30:00+01:00', '1']];
// `seules` : les passes à jouer (par leur nom) ; toutes par défaut.
module.exports = (fichier, env2 = {}, seules = null) => {
  if (process.env.FAUSSE_HEURE) { process.env.NOUVEL_AN = process.env.NOUVEL_AN || ''; return process.env.NOUVEL_AN === '1'; }
  const { spawnSync } = require('child_process');
  let code = 0;
  for (const [nom, heure, an] of PASSES.filter(([n]) => !seules || seules.includes(n))) {
    console.log(`\n════ horloge posée : ${nom} (Paris)`);
    const r = spawnSync(process.execPath, ['-r', path.join(__dirname, '_horloge-fausse.cjs'), fichier, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, TZ: 'Europe/Paris', FAUSSE_HEURE: heure, NOUVEL_AN: an, ...(an ? env2 : {}) } });
    if (r.status !== 0) { code = 1; console.log(`❌ passe « ${nom} » : rouge (code ${r.status})`); }
  }
  process.exit(code);
};
