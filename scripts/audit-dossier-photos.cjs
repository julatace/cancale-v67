#!/usr/bin/env node
// AUDIT « UN DOSSIER GARDE TOUTES SES PHOTOS » (1er déc. 2026, lot etagere-a-poster) — Julien : « aucune limite de 12 photos ».
// EXÉCUTE src/studioPhoto.js (pages de la ligne studio) avec un `fetch` simulé (données INVENTÉES), puis lit le code :
//   P1  25 photos ⇒ 2 pages (20 + 5 : PHOTOS_MAX_PAR_PAIRE, la seule constante, fusion rafale-plus), relues dans l'ordre : les 25, aucune perdue ;
//   P2  la ligne `studio_photos_{N°}` garde ses 20 premières (lecteurs d'hier inchangés) ; une autre paire (N°120) jamais mêlée ;
//   P3  une lecture ratée n'écrit RIEN ;
//   P4  aucun plafond de 12 dans la création d'un dossier (App.jsx) ni dans la feuille « Préparer » (EnAttente.jsx).
// `--mutation` : remet le plafond (slice 12) dans la relecture ⇒ rouge.
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUT = process.argv.includes('--mutation');
const u = JSON.stringify(require('url').pathToFileURL(path.join(R, 'src', 'studioPhoto.js')).href);
const code = `
  const S = await import(${u});
  const base = { url: 'http://banc', auth: () => ({}), withOwner: (o) => o };
  const lignes = { studio_photos_120: { photos: [{ id: 'x', img: 'data:image/jpeg;base64,AAA' }] } };
  let ecritures = 0, panne = false;
  globalThis.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url));
    const rep = (s, b) => ({ ok: s < 300, status: s, json: async () => b, text: async () => JSON.stringify(b), headers: { get: () => null } });
    if (panne) return rep(500, {});
    if ((o.method || 'GET') === 'GET') {
      const like = /id=like\\.([\\w]+)\\*/.exec(u), eq = /id=eq\\.([\\w]+)/.exec(u);
      const ou = /or=\\(id\\.eq\\.([\\w]+),id\\.like\\.([\\w\\\\]+)\\*\\)/.exec(u); if (ou) ou[2] = ou[2].replace(/\\\\/g, "");   // (7 déc.) la ligne exacte + ses pages _s* (src/studioPhoto.js)
      if (ou) return rep(200, Object.entries(lignes).filter(([k]) => k === ou[1] || k.startsWith(ou[2])).map(([id, d]) => ({ id, photos: d.photos })));
      if (like) return rep(200, Object.entries(lignes).filter(([k]) => k.startsWith(like[1])).map(([id, d]) => ({ id, photos: d.photos })));
      if (eq) return rep(200, lignes[eq[1]] ? [{ id: eq[1], data: lignes[eq[1]] }] : []);
      return rep(200, []);
    }
    ecritures++;
    const corps = JSON.parse(o.body || '{}'); const l = Array.isArray(corps) ? corps[0] : corps;
    const eq = /id=eq\\.([\\w]+)/.exec(u); const id = (l && l.id) || (eq && eq[1]);
    if (id) lignes[id] = (l && l.data) || l;
    return rep(201, [l]);
  };
  const nouvelles = Array.from({ length: 25 }, (_, i) => ({ id: 'p' + i, img: 'data:image/jpeg;base64,' + i }));
  const a = await S.ajouterPhotosDossier(base, '12', '12', nouvelles);
  const t = await S.lireStudioTout(base, '12');
  const ${MUT ? 'l0 = t.photos.slice(0, 12)' : 'l0 = t.photos'};
  const r = { a, n: l0.length, ordre: l0.map((p) => p.id).join(',') === nouvelles.map((p) => p.id).join(','), pages: Object.keys(lignes).filter((k) => /^studio_photos_12(_s\\d+)?$/.test(k)).sort(),
    premiere: (lignes.studio_photos_12 && lignes.studio_photos_12.photos || []).length, autre: (lignes.studio_photos_120.photos || []).length };
  // P5 (fusion rafale-plus) un dossier rangé en pages de 12 (3 pages : 12 + 12 + 1) reçoit 1 photo ⇒ redécoupé en 20 + 6, la 3e page
  // VIDÉE : 26 photos relues, aucune en double.
  const vieux = Array.from({ length: 25 }, (_, i) => ({ id: 'v' + i, img: 'data:image/jpeg;base64,v' + i }));
  lignes.studio_photos_77 = { photos: vieux.slice(0, 12) }; lignes.studio_photos_77_s2 = { photos: vieux.slice(12, 24) }; lignes.studio_photos_77_s3 = { photos: vieux.slice(24) };
  await S.ajouterPhotosDossier(base, '77', '77', [{ id: 'neuve', img: 'data:image/jpeg;base64,n' }]);
  const t77 = await S.lireStudioTout(base, '77'); r.p5 = { n: t77.photos.length, uniques: new Set(t77.photos.map((p) => p.id)).size };
  panne = true; const av = ecritures; const b = await S.ajouterPhotosDossier(base, '12', '12', nouvelles); r.panneOk = b.ok; r.panneEcrit = ecritures - av;
  console.log(JSON.stringify(r));`;
let r; try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message).slice(0, 400) }; }
let ko = 0; const dit = (c, m) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c ? '' : ' — ' + JSON.stringify(r))); };
dit(r.a && r.a.ok && r.n === 25 && r.ordre && JSON.stringify(r.pages) === '["studio_photos_12","studio_photos_12_s2"]', 'P1 25 photos ⇒ 2 pages de 20 au plus, relues toutes, dans l\'ordre');
dit(r.premiere === 20 && r.autre === 1, 'P2 la ligne du N° garde ses 20 premières (PHOTOS_MAX_PAR_PAIRE) ; la paire N°120 jamais mêlée');
dit(r.panneOk === false && r.panneEcrit === 0, 'P3 lecture ratée ⇒ rien écrit');
dit(r.p5 && r.p5.n === 26 && r.p5.uniques === 26, 'P5 des pages plus grandes qu\'avant : la page en trop est vidée, aucune photo en double');
const sans = (f) => fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
// (17 déc., demarrage-leger) App.jsx RECOLLÉ (scripts/_source-app.cjs) : creerArticleEnAttente vit dans src/ecrans/GestesDifferes.js, même code.
const app = require('./_source-app.cjs').sourceAppCode(R).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1'); const bloc = (app.match(/async function creerArticleEnAttente[\s\S]*?\n}\n/) || [''])[0];
const ea = sans('src/enAttente/EnAttente.jsx'); const creer = (ea.match(/export function Creer\([\s\S]*?\n}\n/) || [''])[0];
dit(bloc && creer && !/slice\(\s*0\s*,\s*12|slice\(-12\)|>=\s*12|12\s*-\s*photos/.test(bloc + creer) && /ajouterPhotosDossier/.test(bloc), 'P4 aucun plafond de 12 à la création ni dans « Préparer »');
console.log(ko ? `\n${ko} rouge(s)${MUT ? ' (mutation)' : ''}` : '\naudit-dossier-photos : tout est vert'); process.exit(ko ? 1 : 0);
