// ════════════════════════════════════════════════════════════════════════════
//  AUCUN DÉTOURAGE À CLÉ, AUCUN SERVICE TIERS (18 déc. — lot sans-cle-detourage)
//        node scripts/audit-photoroom-cle.cjs [--src dossier] [--prouve]
//
//  (Le nom du fichier est gardé : la CI d'une PR le lance par ce nom, scripts/ci-controles.py.) Jusqu'au 17 déc., cet
//  audit exécutait la route de la clé du vendeur pour un service de détourage payant. Julien, 18 déc. : « si ça
//  demande encore une clé, on l'enlève » — et le 28 nov. (CLAUDE.md §2.9) : « je ne veux pas avoir à mettre de clé, ni
//  pour moi ni pour les utilisateurs ». Le détourage se fait dans le navigateur (src/studioPhoto.js). Ce qui est exigé :
//    G1 le mot « photoroom » n'existe plus dans src/ ni api/ (code ET commentaires), SAUF les deux identifiants de
//       lignes secrètes que l'export et la sauvegarde EXCLUENT ('vrm_photoroom_cle', 'photoroom_cle' : les anciennes
//       clés restent en base, rien n'est effacé — elles ne doivent jamais sortir dans un fichier) ;
//    G2 aucun autre service de détourage tiers (remove.bg, Clipdrop, Pixian, Slazzer, removal.ai…) dans src/, api/,
//       l'extension ;
//    G3 la route `/api/ai?mode=detourage` (et l'ancienne réécriture /api/detourage) EXÉCUTÉE : 410 `retire`, AUCUN
//       appel sortant, aucune clé lue ;
//    G4 plus de route `mode=photoroom`, plus de api/_lib/photoroom-cle.js ni api/_lib/detourage.js, plus de
//       src/photoroomCle.js ;
//    G5 le Studio photo ne détoure que par le moteur local (`detourerSurFond`), sans appel à /api/.
//  §6.1 : `--prouve` réinjecte le mot dans une copie de src/ et l'audit doit rougir ; « rouge sur main » se prouve par
//  `--src <arbre de main>` (docs/passation/2026-12-18-sans-cle-detourage.md).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sans-cle-'));
  for (const d of ['src', 'api', 'vinted-sync-extension']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true, filter: (s) => !/node_modules/.test(s) });
  const cas = [
    ['src/ecrans/Vestiaire.jsx', (s) => s + "\nexport const X = 'Ta clé Photoroom';\n", 'G1'],
    ['api/ai.js', (s) => s.replace("res.status(410)", "await fetch('https://sdk.photo' + 'room.com/v1/segment');\n  res.status(410)"), 'G3'],
    ['vinted-sync-extension/background.js', (s) => s + "\nconst Y = 'https://api.remove.bg/v1.0/removebg';\n", 'G2'],
  ];
  let rate = 0;
  for (const [f, mut, attendu] of cas) {
    const p = path.join(tmp, f); const avant = fs.readFileSync(p, 'utf8');
    fs.writeFileSync(p, mut(avant));
    const r = cp.spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0 && new RegExp(`❌ ${attendu}`).test(r.stdout);
    console.log(`${rouge ? '✅' : '❌'} --prouve : ${f} réaffaibli ⇒ ${attendu} rougit`);
    if (!rouge) rate++;
    fs.writeFileSync(p, avant);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(rate ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}${det ? ' — ' + det : ''}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const fichiers = (dir, re = /\.(jsx?|cjs|mjs|css|json|html)$/) => {
  const out = []; const d0 = path.join(RACINE, dir); if (!fs.existsSync(d0)) return out;
  const marche = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') marche(p); } else if (re.test(e.name)) out.push(p); } };
  marche(d0); return out;
};
const rel = (p) => path.relative(RACINE, p);
const PERMIS = /'(?:vrm_)?photoroom_cle'/g;   // les identifiants des lignes secrètes EXCLUES de l'export et de la sauvegarde

// G1
const avecMot = [];
for (const p of [...fichiers('src'), ...fichiers('api')]) {
  const s = fs.readFileSync(p, 'utf8').replace(PERMIS, "'ligne_secrete'");
  s.split('\n').forEach((l, i) => { if (/photo\s*room/i.test(l)) avecMot.push(`${rel(p)}:${i + 1}`); });
}
dit(avecMot.length === 0, 'G1 « photoroom » n’existe plus dans src/ ni api/ (hors identifiants de lignes secrètes exclues)', avecMot.slice(0, 6).join(' · ') || 'aucune occurrence');
// G1 bis : les identifiants secrets restent EXCLUS (sinon une ancienne clé partirait dans un export).
for (const f of ['api/_lib/export-rgpd.js', 'src/sauvegardeDonnees.js']) {
  const p = path.join(RACINE, f); const s = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  dit(/SECRETS\s*=\s*\[[^\]]*'vrm_photoroom_cle'/.test(s), `G1 bis ${f} : l’ancienne ligne de clé reste EXCLUE de l’export`);
}

// G2
const TIERS = /remove\.bg|removebg|clipdrop|pixian\.ai|slazzer|removal\.ai|backgroundremover|photoroom/i;
const tiers = [];
for (const p of [...fichiers('src'), ...fichiers('api'), ...fichiers('vinted-sync-extension', /\.(js|json|html)$/)]) {
  const s = fs.readFileSync(p, 'utf8').replace(PERMIS, "'ligne_secrete'").replace(/(^|[^:])\/\/[^\n]*/g, '$1').replace(/\/\*[\s\S]*?\*\//g, '');
  if (TIERS.test(s)) tiers.push(rel(p));
}
dit(tiers.length === 0, 'G2 aucun service de détourage tiers (code de src/, api/, extension)', tiers.slice(0, 6).join(' · ') || 'aucun');

// G4
const absents = ['api/_lib/photoroom-cle.js', 'api/_lib/detourage.js', 'src/photoroomCle.js'].filter((f) => fs.existsSync(path.join(RACINE, f)));
dit(absents.length === 0, 'G4 les modules de la clé et du détourage serveur sont retirés', absents.join(', ') || 'retirés');
const compteSrc = fs.existsSync(path.join(RACINE, 'api/compte.js')) ? fs.readFileSync(path.join(RACINE, 'api/compte.js'), 'utf8') : '';
dit(!/mode\s*===\s*'photoroom'/.test(compteSrc), 'G4 /api/compte n’a plus de mode « photoroom »');

// G5
const studio = ['src/StudioPhoto.jsx', 'src/studioPhoto.js', 'src/StudioTuto.jsx', 'src/studioDetourage.js'].map((f) => { const p = path.join(RACINE, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; }).join('\n').replace(/\/\/[^\n]*/g, '');
dit(/detourerSurFond\(/.test(studio) && !/\/api\/(ai|detourage|compte)/.test(studio), 'G5 le Studio détoure par le moteur local seulement (aucun appel à /api/)');

// G3 (exécutée)
(async () => {
  const sortants = [];
  const fetch0 = globalThis.fetch;
  globalThis.fetch = async (u) => { sortants.push(String(u)); throw new Error('appel sortant interdit au banc'); };
  const avantEnv = { ...process.env };
  process.env.PHOTOROOM_API_KEY = 'cle-inventee-du-banc';
  try {
    const ai = await import('file://' + path.join(RACINE, 'api', 'ai.js'));
    for (const q of [{ mode: 'detourage' }, {}]) {
      const res = { code: 0, corps: null, entetes: {}, status(c) { this.code = c; return this; }, json(j) { this.corps = j; return this; }, setHeader(k, v) { this.entetes[k] = v; }, end() { return this; } };
      await ai.default({ method: 'POST', query: q, headers: { authorization: 'Bearer a.b.c' }, body: { sha: 'a'.repeat(64), b64: '/9j/' } }, res);
      dit(res.code === 410 && res.corps && res.corps.reason === 'retire', `G3 /api/ai${q.mode ? '?mode=detourage' : ''} ⇒ 410 « retire »`, `${res.code} ${res.corps && res.corps.reason}`);
    }
    dit(sortants.length === 0, 'G3 aucun appel sortant (ni service tiers, ni base)', sortants.join(' · ') || 'aucun');
  } catch (e) { dit(false, 'G3 la route /api/ai se charge et s’exécute', e && e.message); }
  finally { globalThis.fetch = fetch0; for (const k of Object.keys(process.env)) if (!(k in avantEnv)) delete process.env[k]; }
  console.log(`\n${ko ? '❌' : '✅'} audit-photoroom-cle (sans clé de détourage) : ${ok} contrôles ok, ${ko} ko`);
  process.exit(ko ? 1 : 0);
})();
