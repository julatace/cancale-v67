#!/usr/bin/env node
// audit-favoris-version-min — 7 déc. (Julien : « Vinted a refusé une demande… ça ne doit plus être possible »).
// Sa capture montrait la fenêtre d'une extension d'AVANT le sas des favoris (5.557, 5.561) restée dans un de ses Chrome.
// Règle : le serveur refuse `consommer` à une extension plus ancienne que VERSION_FAVORIS_MIN, AVANT toute requête chez
// Vinted ; la réservation est rendue (favori « en attente », place et temps rendus), la file s'arrête en le disant,
// « Reprendre » marche après la mise à jour. Exécute la VRAIE file (api/_lib/favoris-file.js) et lit le VRAI routage.
//   node scripts/audit-favoris-version-min.cjs            → contrôles
//   node scripts/audit-favoris-version-min.cjs --prouve   → chaque mutation doit rendre le contrôle rouge
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const RACINE = path.resolve(__dirname, '..');

const MUTATIONS = {
  'seuil-bas': ['favoris-file.js', "VERSION_FAVORIS_MIN='5.561.0'", "VERSION_FAVORIS_MIN='5.217.0'"],
  'reservation-gardee': ['favoris-file.js', "if(j&&j.etat==='reserve')j.etat='attente';", ''],
  'file-active': ['favoris-file.js', "if(!auto)g.active=false;", ""],
  'routage-absent': ['favoris.js', 'if(!versionAuMoins(c.version)){', 'if(false){'],
};

async function controles(racine) {
  let ok = 0, ko = 0;
  const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
  const F = await import(pathToFileURL(path.join(racine, 'api', '_lib', 'favoris-file.js')).href + '?t=' + Math.random());
  const OWNER = 'owner-banc';
  const v = (x) => F.versionAuMoins(x);
  dit(v('5.561.0') && v('5.562.0') && v('6.0.0') && v('5.1000.0'), 'V1 5.561 et plus : permis');
  dit(!v('5.553.0') && !v('5.560.9') && !v('5.56.9') && !v('') && !v(undefined) && !v('5.561'), 'V2 plus ancien, absent ou mal formé : refusé');

  const targets = Array.from({ length: 3 }, (_, i) => ({ itemId: String(9000 + i), recipientId: String(7000 + i), notificationId: 'n' + i, initiator: 'favourite' }));
  const t0 = Date.now();
  let d = F.lancerFile(null, { owner: OWNER, targets, message: 'Bonjour', intervalleMinutes: 0, maintenant: t0, lot: 'lot1' }).data;
  const jeton = '00000000-0000-4000-8000-000000000001';
  const r = F.reserverFile(d, { owner: OWNER, maintenant: t0 + 1000, jeton, suivi: 's' });
  d = r.data;
  dit(!!r.valeur.travail && d.enCours && d.enCours.jeton === jeton, 'V3 une réservation est faite (préalable)');
  const tentAvant = d.tentatives.length;
  const p = F.refuserExtensionPerimee(JSON.parse(JSON.stringify(d)), { owner: OWNER, jeton });
  const g = p.data && p.data.groupes[OWNER];
  dit(!!p.data && p.data.enCours === null, 'V4 la réservation est rendue (plus rien en cours)');
  dit(g && g.jobs.filter((j) => j.etat === 'attente').length === 3, 'V5 les 3 favoris restent « en attente » (aucun perdu, aucun « pas envoyé »)', g && JSON.stringify(g.jobs.map((j) => j.etat)));
  dit(g && g.active === false && /Mets à jour l’extension/.test(String(g.raison || '')), 'V6 la file s’arrête et dit le geste');
  dit(p.data && p.data.tentatives.length === tentAvant - 1, 'V7 la tentative ne compte pas dans le plafond');
  let consomme = null; try { F.consommerFile(p.data, { owner: OWNER, jeton, maintenant: t0 + 2000 }); consomme = 'accepte'; } catch (e) { consomme = 'refuse'; }
  dit(consomme === 'refuse', 'V8 l’ancien jeton ne peut plus être consommé');
  let repris = null; try { repris = F.reprendreFile(p.data, { owner: OWNER, maintenant: t0 + 3000 }); } catch (e) { repris = null; }
  dit(!!repris && repris.data.groupes[OWNER].active === true, 'V9 après la mise à jour, « Reprendre » repart');

  const src = fs.readFileSync(path.join(racine, 'api', '_lib', 'favoris.js'), 'utf8');
  const bloc = (src.split("c.action==='consommer'")[1] || '').split("c.action==='prolonger'")[0];
  const iGarde = bloc.indexOf('if(!versionAuMoins(c.version)){'), iCons = bloc.indexOf('consommerFile(');
  dit(iGarde > 0 && iCons > iGarde && /refuserExtensionPerimee/.test(bloc.slice(iGarde, iCons)) && /throw new RefusFavoris\(MESSAGE_EXTENSION_PERIMEE/.test(bloc.slice(iGarde, iCons)), 'V10 le routage refuse AVANT consommerFile et rend la réservation');
  const bg = fs.readFileSync(path.join(racine, 'vinted-sync-extension', 'background.js'), 'utf8');
  const ver = (/const CODE_VERSION = '([\d.]+)'/.exec(bg) || [])[1];
  dit(F.versionAuMoins(ver), `V11 l’extension servie (${ver}) passe le seuil`);
  const nConsommer = (bg.match(/action:'consommer'/g) || []).length;
  dit(nConsommer === 1 && /action:'consommer',jeton:body\.jeton,version:CODE_VERSION/.test(bg), 'V12 un seul chemin d’envoi, qui porte sa version');
  return { ok, ko };
}

(async () => {
  if (process.argv.includes('--prouve')) {
    let rouges = 0;
    for (const [nom, [fichier, a, b]] of Object.entries(MUTATIONS)) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vmin-'));
      fs.mkdirSync(path.join(tmp, 'api', '_lib'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'vinted-sync-extension'), { recursive: true });
      execFileSync('cp', ['-r', path.join(RACINE, 'api', '_lib'), path.join(tmp, 'api')]);
      execFileSync('cp', ['-r', path.join(RACINE, 'src'), tmp]);
      fs.copyFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), path.join(tmp, 'vinted-sync-extension', 'background.js'));
      fs.writeFileSync(path.join(tmp, 'package.json'), fs.readFileSync(path.join(RACINE, 'package.json')));
      const f = path.join(tmp, 'api', '_lib', fichier);
      const s = fs.readFileSync(f, 'utf8');
      if (!s.includes(a)) { console.log(`mutation introuvable : ${nom}`); process.exit(2); }
      fs.writeFileSync(f, s.split(a).join(b));
      const r = await controles(tmp);
      console.log(`${r.ko ? '🔴' : '🟢'} mutation ${nom} : ${r.ko} rouge(s)`);
      if (r.ko) rouges++;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    const n = Object.keys(MUTATIONS).length;
    console.log(`\n${rouges}/${n} mutations rouges`);
    process.exit(rouges === n ? 0 : 1);
  }
  const r = await controles(RACINE);
  console.log(`\n${r.ok} vert(s), ${r.ko} rouge(s)`);
  process.exit(r.ko ? 1 : 0);
})();
