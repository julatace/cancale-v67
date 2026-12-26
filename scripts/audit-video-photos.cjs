// ═════════════════════════════════════════════════════════════════════════════
//  LA VIDÉO FAITE AVEC SES PHOTOS, DANS LE NAVIGATEUR (23 déc. 2026, lot idees-dix), EXÉCUTÉ.
//        node scripts/audit-video-photos.cjs [--src dossier] [--sans-navigateur]
//
//  A. Le VRAI module (src/ebay/videoDepuisPhotos.js), ses calculs purs : la vidéo est toujours SOUS la minute d'eBay
//     (12 photos au plus, 2 s de marge), au moins 2 photos, chaque photo ENTIÈRE dans le carré (jamais rognée), le fondu
//     n'apparaît qu'en fin de photo, le type choisi est un .mp4 H.264 (jamais un .webm) ;
//  B. Dans Chromium (le vrai module chargé en page, aucune dépendance réseau) :
//     · des photos à LUI (fichiers) ⇒ si ce navigateur sait enregistrer un .mp4 H.264 : un fichier .mp4 non vide, jugé
//       bon par la règle d'eBay (src/ebay/videoEbay.js, jugerVideo) ; sinon « navigateur », et AUCUN fichier ;
//     · des photos d'un autre site qui ne le permet pas (sans en-tête CORS) ⇒ « photos-illisibles », aucun fichier ;
//     · une seule photo ⇒ « trop-peu ».
//  C. Le source : aucun appel réseau dans le module (ni fetch, ni XMLHttpRequest, ni clé), et la fiche passe la vidéo
//     faite par le chemin EXISTANT (`choisir`, puis SON « Envoyer » confirmé).
//  M. MUTATIONS : rognée au lieu d'entière · plafond d'eBay oublié · .webm accepté ⇒ au moins un ROUGE chacune.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const SANS_NAV = process.argv.includes('--sans-navigateur');
const SANS_MUTATION = process.argv.includes('--sans-mutation');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };

async function pur() {
  const M = await import(pathToFileURL(path.join(RACINE, 'src/ebay/videoDepuisPhotos.js')).href);
  const E = await import(pathToFileURL(path.join(RACINE, 'src/ebay/videoEbay.js')).href);
  let sous = true;
  for (let n = 2; n <= 40; n++) { const p = M.planVideo(n); if (!p.ok || p.total > E.VIDEO_MAX_SECONDES - 1 || p.photos > M.PHOTOS_MAX) sous = false; }
  const p30 = M.planVideo(30, { parPhoto: 10 });
  dit(sous && p30.total <= E.VIDEO_MAX_SECONDES - 1, 'A. la vidéo est toujours sous la minute d\'eBay (même 30 photos à 10 s demandées)', JSON.stringify(p30));
  dit(M.planVideo(1).ok === false && M.planVideo(1).raison === 'trop-peu' && M.planVideo(0).ok === false, 'A. une seule photo ⇒ « trop-peu », aucune vidéo');
  const c1 = M.cadre(600, 1200, 1080, 1), c2 = M.cadre(1600, 900, 1080, 1), c3 = M.cadre(800, 800, 1080, 1.06);
  const dedans = (c) => c.x >= -0.01 && c.y >= -0.01 && c.x + c.w <= 1080.01 && c.y + c.h <= 1080.01;
  dit(dedans(c1) && dedans(c2) && Math.abs(c1.h - 1080) < 0.01 && Math.abs(c2.w - 1080) < 0.01 && Math.abs(c1.w / c1.h - 0.5) < 1e-6, 'A. une photo en hauteur ou en largeur tient ENTIÈRE dans le carré, proportions gardées', JSON.stringify([c1, c2]));
  dit(c3.w > 1080 * 1.0 && M.cadre(0, 10) === null, 'A. le zoom agrandit (léger), une image sans taille ⇒ rien', JSON.stringify(c3));
  const p = M.planVideo(3);
  const a = M.instant(0.1, p), b = M.instant(p.parPhoto - 0.1, p), c = M.instant(p.total + 5, p);
  dit(a.i === 0 && !a.suivante && b.i === 0 && b.suivante && b.suivante.i === 1 && b.suivante.alpha > 0 && c.i === 2 && !c.suivante, 'A. le fondu vers la suivante n\'apparaît qu\'en fin de photo, jamais après la dernière', JSON.stringify([a, b, c]));
  dit(M.typeMp4((t) => t === 'video/webm') === null && M.typeMp4(() => true) === 'video/mp4;codecs=avc1.42E01E' && M.typeMp4((t) => t === 'video/mp4') === 'video/mp4' && M.typeMp4(null) === null, 'A. seul un .mp4 est choisi (jamais un .webm), H.264 d\'abord');
  const src = fs.readFileSync(path.join(RACINE, 'src/ebay/videoDepuisPhotos.js'), 'utf8').replace(/\/\/.*$/gm, '');
  dit(!/\bfetch\s*\(|XMLHttpRequest|api\/|apiKey|cle_api|Authorization/i.test(src), 'C. le module ne fait aucun appel réseau, aucune clé');
  const fiche = fs.readFileSync(path.join(RACINE, 'src/ebay/VideoAnnonce.jsx'), 'utf8');
  dit(/fabriquerVideo\(/.test(fiche) && /await choisir\(r\.fichier, r\.duree\)/.test(fiche) && /data-ebay-video-faire/.test(fiche), 'C. la fiche passe la vidéo faite par le chemin existant (jugée, puis SON « Envoyer »)');
}

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAHUlEQVR4nGP8z8DwnwEJMDEwMDAwMjIyMjIyMgIAQM0D/Qz3DKcAAAAASUVORK5CYII=', 'base64');

async function navigateur() {
  let chromium;
  try { ({ chromium } = require(path.join(RACINE, 'node_modules', 'playwright'))); } catch (_) { try { ({ chromium } = require('playwright')); } catch (e) { dit(false, 'B. playwright introuvable', String(e)); return; } }
  const exe = (() => { try { return fs.statSync('/opt/pw-browsers/chromium').isFile() ? '/opt/pw-browsers/chromium' : undefined; } catch (_) { return undefined; } })();
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--no-sandbox'], ...(exe && fs.existsSync(exe) ? { executablePath: exe } : {}) });
  const page = await nav.newPage();
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.host === 'banc.local') {
      if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>banc</title>' });
      const f = path.join(RACINE, u.pathname);
      if (f.startsWith(path.join(RACINE, 'src')) && fs.existsSync(f)) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(f) });
      return route.fulfill({ status: 404, body: '' });
    }
    // Un site qui ne permet PAS la lecture par une autre origine. (24 déc.) Playwright ajoute de lui-même
    // `Access-Control-Allow-Origin` à une réponse servie par `fulfill` qui n'en a pas : l'absence ne se simule plus, on pose
    // donc une origine AUTRE que celle de la page (ce que fait un vrai serveur qui n'autorise que les siens).
    if (u.host === 'autre.local') return route.fulfill({ contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': 'https://seulement-lui.local' } });
    return route.abort();
  });
  await page.goto('http://banc.local/');
  const r = await page.evaluate(async () => {
    const M = await import('/src/ebay/videoDepuisPhotos.js');
    const E = await import('/src/ebay/videoEbay.js');
    const photo = (coul, w, h) => new Promise((ok) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = coul; x.fillRect(0, 0, w, h); x.fillStyle = '#000'; x.fillRect(w / 4, h / 4, w / 2, h / 2); c.toBlob((b) => ok(new File([b], coul + '.png', { type: 'image/png' })), 'image/png'); });
    const fichiers = [await photo('#c33', 600, 900), await photo('#3c3', 900, 600)];
    const sait = typeof MediaRecorder !== 'undefined' ? M.typeMp4((t) => MediaRecorder.isTypeSupported(t)) : null;
    const v = await M.fabriquerVideo(fichiers, { parPhoto: 1 });
    const out = { sait, ok: v.ok, raison: v.raison || '', taille: v.fichier ? v.fichier.size : 0, type: v.fichier ? v.fichier.type : '', nom: v.fichier ? v.fichier.name : '' };
    if (v.ok) out.juge = E.jugerVideo({ taille: v.fichier.size, duree: v.duree, type: v.fichier.type, nom: v.fichier.name });
    const ail = await M.fabriquerVideo(['http://autre.local/a.png', 'http://autre.local/b.png'], { parPhoto: 1 });
    out.ailleurs = { ok: ail.ok, raison: ail.raison || '', fichier: !!ail.fichier };
    const une = await M.fabriquerVideo([fichiers[0]], { parPhoto: 1 });
    out.une = { ok: une.ok, raison: une.raison || '' };
    return out;
  });
  await nav.close();
  if (r.sait) {
    dit(r.ok && r.taille > 0 && r.type === 'video/mp4' && /\.mp4$/.test(r.nom) && r.juge && r.juge.ok, 'B. ce navigateur sait faire un .mp4 : la vidéo est faite et jugée bonne par la règle d\'eBay', JSON.stringify(r));
  } else {
    dit(!r.ok && r.raison === 'navigateur' && r.taille === 0, 'B. ce navigateur ne sait pas faire de .mp4 H.264 (Chromium sans codec) : « navigateur », aucun fichier', JSON.stringify(r));
  }
  const ailleursAttendu = r.sait ? 'photos-illisibles' : 'navigateur';
  dit(!r.ailleurs.ok && !r.ailleurs.fichier && r.ailleurs.raison === ailleursAttendu, `B. des photos d'un autre site sans permission ⇒ « ${ailleursAttendu} », aucun fichier`, JSON.stringify(r.ailleurs));
  dit(!r.une.ok && (r.une.raison === 'trop-peu' || (!r.sait && r.une.raison === 'navigateur')), 'B. une seule photo ⇒ aucune vidéo', JSON.stringify(r.une));
  return r;
}

function mutant(nom, de, vers) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-video-'));
  fs.cpSync(path.join(RACINE, 'src', 'ebay'), path.join(tmp, 'src', 'ebay'), { recursive: true });
  const f = path.join(tmp, 'src/ebay/videoDepuisPhotos.js');
  const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(de)) { fs.rmSync(tmp, { recursive: true, force: true }); return { nom, rouges: -1 }; }
  fs.writeFileSync(f, s.replace(de, vers));
  const r = spawnSync(process.execPath, [__filename, '--src', tmp, '--sans-navigateur', '--sans-mutation'], { encoding: 'utf8', timeout: 60000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  return { nom, rouges: ((r.stdout || '').match(/^❌/gm) || []).length };
}

(async () => {
  await pur();
  if (!SANS_NAV) await navigateur();
  if (!SANS_MUTATION) {
    for (const m of [
      mutant('rognée au lieu d\'entière', 'const e = Math.min(cote / W, cote / H) * z;', 'const e = Math.max(cote / W, cote / H) * z;'),
      mutant('plafond d\'eBay oublié', 'const p = Math.min(Number(parPhoto) > 0 ? Number(parPhoto) : SECONDES_PAR_PHOTO, plafond / k);', 'const p = Number(parPhoto) > 0 ? Number(parPhoto) : SECONDES_PAR_PHOTO;'),
      mutant('.webm accepté', "'video/mp4;codecs=h264', 'video/mp4']", "'video/mp4;codecs=h264', 'video/mp4', 'video/webm']"),
    ]) dit(m.rouges > 0, `M. mutation « ${m.nom} » ⇒ l'audit passe au rouge — ${m.rouges} contrôle(s) rouge(s)`);
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
