#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU PAQUET CHROME WEB STORE (15 déc. 2026)   —   node scripts/audit-web-store.cjs
//
//  Décision de Julien (15 déc.) : l'extension va AUSSI sur le Chrome Web Store, « non répertoriée », pour se mettre à
//  jour toute seule ; le zip « un dossier » (§2.6) et les paquets Orion / Kops restent. Ce fichier prouve :
//   A. le paquet public/VRM-extension-webstore.zip est conforme (manifest.json à la racine, MV3, ni `key` ni
//      `update_url`, aucun code distant, chaque autorisation sert ET est justifiée dans les fiches) — `verifierPaquet` ;
//   B. il porte EXACTEMENT le code de public/VRM-extension.zip (même version, mêmes octets, README mis à part) ;
//   C. la chaîne de régénération le refait : `zip-extension.cjs` lancé dans une copie de l'arbre écrit le même zip,
//      octet pour octet (fabrication déterministe : date fixe, ordre trié) ;
//   D. la vérification ROUGIT sur chaque défaut (mutations : eval, `key`, autorisation sans usage, justification
//      absente, dossier autour du manifeste, script d'une adresse) — un contrôle qui ne peut pas échouer ne prouve rien ;
//   E. l'app ne montre jamais un lien mort : EXTENSION_STORE_URL vide ou une fiche bien formée ; sinon le zip ;
//   F. rien ne dépend de l'IDENTIFIANT de l'extension (la boutique en donnera un autre que le « non empaqueté ») :
//      aucun identifiant écrit en dur, le pont l'annonce, le serveur admet toute origine d'extension,
//      `externally_connectable` vise vrm.center (une origine, pas un identifiant) ;
//   G. le paquet, DÉZIPPÉ tel que la boutique le recevra, se charge dans Chromium : service worker vivant, version,
//      identifiant de 32 lettres, fenêtre de l'icône sans erreur.
//  Lecture seule (rien n'est écrit dans le dépôt ; copies dans le dossier temporaire).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const W = require('./paquet-web-store.cjs');
const Z = require('./zip-extension.cjs');

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-webstore-'));
const SRC = path.join(RACINE, 'vinted-sync-extension');

(async () => {
  // ── A. Conforme ──
  const existe = fs.existsSync(W.ZIP_PUBLIC);
  dit(existe, 'A le paquet du Web Store est livré (public/VRM-extension-webstore.zip)', existe ? '' : 'introuvable — node scripts/zip-extension.cjs (ou scripts/paquet-web-store.cjs)');
  if (!existe) return;
  const buf = fs.readFileSync(W.ZIP_PUBLIC);
  const { erreurs, infos } = W.verifierPaquet(buf);
  dit(erreurs.length === 0, `A conforme au Web Store : manifest.json à la racine, MV3 ${infos.version}, ni key ni update_url, aucun code distant, ${(infos.permissions || []).length} autorisations et ${(infos.hotes || []).length} hôtes qui servent et sont justifiés`, erreurs.join(' · '));
  dit(Array.isArray(infos.codeDistant) && infos.codeDistant.length === 0, 'A aucun code distant (arbre du code : eval, Function, import(), importScripts, minuterie à chaîne, executeScript({code}), <script> d’une adresse)', (infos.codeDistant || []).join(' · '));

  // ── B. Le même code que le zip servi ──
  const servi = W.lireZip(fs.readFileSync(W.ZIP_DOSSIER));
  const store = W.lireZip(buf);
  const nServi = Object.keys(servi).filter((n) => !n.endsWith('/') && !/\/README\.md$/.test(n));
  const racines = [...new Set(nServi.map((n) => n.split('/')[0]))];
  const nStore = Object.keys(store).filter((n) => !n.endsWith('/'));
  const diff = [];
  const PB = require('./_paquet-boutique.cjs');
  for (const n of nServi) { const f = n.slice(racines[0].length + 1); const r = PB.comparer(f, servi[n], store[f] || null); if (r) diff.push(f + ' (' + r + ')'); }
  { const bS = store['background.js'] ? store['background.js'].toString('utf8') : '';
    // Le commentaire part à la fabrication : la déclaration, une seule, à vrai.
    dit(/^const PAQUET_BOUTIQUE = true;$/m.test(bS) && (bS.match(/\bPAQUET_BOUTIQUE\s*=(?!=)/g) || []).length === 1, 'B le paquet du Store coupe les messages automatiques (PAQUET_BOUTIQUE = true)'); }
  for (const f of nStore) if (!servi[racines[0] + '/' + f]) diff.push(f + ' (en trop)');
  dit(racines.length === 1 && diff.length === 0 && nStore.length === nServi.length, `B même code que public/VRM-extension.zip (${nStore.length} fichiers, même programme sans les commentaires ; le zip servi garde son dossier « ${racines[0]} »)`, diff.slice(0, 8).join(', '));
  let vServi = ''; try { vServi = JSON.parse(servi[racines[0] + '/manifest.json'].toString('utf8')).version; } catch (_) {}
  dit(vServi && vServi === infos.version, `B même version que le zip servi (${infos.version})`, `servi ${vServi}`);

  // ── C. La chaîne de régénération le refait, à l'identique ──
  {
    const arbre = path.join(tmp, 'arbre');
    for (const d of ['vinted-sync-extension', 'scripts/extension-orion', 'scripts/extension-firefox', 'vrm-kops-copieur']) fs.cpSync(path.join(RACINE, d), path.join(arbre, d), { recursive: true });
    fs.mkdirSync(path.join(arbre, 'public'), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'scripts', 'zip-extension.cjs'), path.join(arbre, 'scripts', 'zip-extension.cjs'));
    // (23 déc., 5.793) Orion, Firefox, Safari : le manifeste DÉCLARÉ (Leboncoin, Vestiaire) vient de `_sites-facultatifs.cjs`.
    fs.copyFileSync(path.join(RACINE, 'scripts', '_sites-facultatifs.cjs'), path.join(arbre, 'scripts', '_sites-facultatifs.cjs'));
    fs.copyFileSync(path.join(RACINE, 'scripts', '_paquet-boutique.cjs'), path.join(arbre, 'scripts', '_paquet-boutique.cjs'));
    fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(arbre, 'node_modules'));   // acorn et postcss
    const notice = path.join(RACINE, 'public', 'VRM-Orion-installation.txt');
    if (fs.existsSync(notice)) fs.copyFileSync(notice, path.join(arbre, 'public', 'VRM-Orion-installation.txt'));
    let sortie = '';
    try { sortie = execFileSync(process.execPath, [path.join(arbre, 'scripts', 'zip-extension.cjs')], { cwd: arbre, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { sortie = 'ÉCHEC ' + String(e.stderr || e.message).slice(0, 300); }
    const refait = path.join(arbre, 'public', 'VRM-extension-webstore.zip');
    const pareil = fs.existsSync(refait) && Buffer.compare(fs.readFileSync(refait), buf) === 0;
    // (23 déc.) Le diagnostic NOMME les entrées qui diffèrent (contenu, en trop, en moins) : « PÉRIMÉ » seul ne disait pas
    // quoi (en CI, une copie mutée d'un autre audit entrait dans le dossier de l'extension). Le verdict ne change pas.
    let ecarts = '';
    if (!pareil && fs.existsSync(refait)) { try { const a = W.lireZip(fs.readFileSync(refait)), b = W.lireZip(buf), e = [];
      for (const n of Object.keys(a)) if (!b[n]) e.push(n + ' (en trop dans le refait)'); else if (Buffer.compare(a[n], b[n]) !== 0) e.push(n);
      for (const n of Object.keys(b)) if (!a[n]) e.push(n + ' (absent du refait)');
      ecarts = e.length ? ' · écarts : ' + e.slice(0, 12).join(', ') : ' · mêmes contenus (dates ou attributs)'; } catch (_) {} }
    dit(pareil, 'C `node scripts/zip-extension.cjs` refait public/VRM-extension-webstore.zip, octet pour octet (le zip livré est celui du code)', pareil ? '' : (fs.existsSync(refait) ? 'zip livré PÉRIMÉ — node scripts/zip-extension.cjs' + ecarts : 'la chaîne ne le fabrique pas : ' + sortie.slice(-200)));
    dit(fs.existsSync(path.join(arbre, 'public', 'VRM-extension.zip')) && fs.existsSync(path.join(arbre, 'public', 'VRM-Kops.zip')) && fs.existsSync(path.join(arbre, 'public', 'VRM-Orion-dossier.zip')), 'C le zip « un dossier », Kops et Orion sont toujours fabriqués à côté (§2.6 : le zip reste)');
  }

  // ── D. La vérification rougit sur chaque défaut (mutations) ──
  {
    const mut = (nom, changer, attendu) => {
      const d = path.join(tmp, 'mut-' + nom);
      fs.cpSync(SRC, d, { recursive: true });
      changer(d);
      const z = path.join(tmp, nom + '.zip');
      Z.paquetWebStore(d, z);
      let b = fs.readFileSync(z);
      if (nom === 'dossier') { const e = path.join(tmp, 'enveloppe'); fs.mkdirSync(e, { recursive: true }); fs.cpSync(d, path.join(e, 'VRM-extension'), { recursive: true }); fs.rmSync(path.join(e, 'VRM-extension', 'README.md'), { force: true }); execFileSync('zip', ['-qrX', z + '2', 'VRM-extension'], { cwd: e }); b = fs.readFileSync(z + '2'); }
      const r = W.verifierPaquet(b, { source: d });
      const vu = r.erreurs.some((x) => attendu.test(x));
      dit(vu, `D mutation « ${nom} » ⇒ la vérification rougit`, vu ? '' : 'NON VUE — erreurs : ' + r.erreurs.slice(0, 3).join(' · '));
    };
    const man = (d, f) => { const p = path.join(d, 'manifest.json'); const m = JSON.parse(fs.readFileSync(p, 'utf8')); f(m); fs.writeFileSync(p, JSON.stringify(m, null, 2)); };
    mut('eval', (d) => fs.appendFileSync(path.join(d, 'popup.js'), '\n;(function(){ const x = "1"; return eval(x); });\n'), /code distant : popup\.js : eval/);
    mut('new-function', (d) => fs.appendFileSync(path.join(d, 'vrm-ui.js'), '\n;(function(){ return new Function("return 1"); });\n'), /code distant : vrm-ui\.js : Function/);
    mut('import-dynamique', (d) => fs.appendFileSync(path.join(d, 'vrm-mots.js'), '\n;(function(){ return import("https://exemple.test/x.js"); });\n'), /code distant : vrm-mots\.js : import\(\)/);
    mut('script-distant', (d) => fs.appendFileSync(path.join(d, 'content.js'), '\n;(function(){ const s = document.createElement("script"); s.src = "https://exemple.test/x.js"; });\n'), /code distant : content\.js : <script>/);
    mut('popup-script-distant', (d) => fs.writeFileSync(path.join(d, 'popup.html'), fs.readFileSync(path.join(d, 'popup.html'), 'utf8').replace('</body>', '<script src="https://exemple.test/x.js"></script></body>')), /popup\.html : <script src/);
    mut('key', (d) => man(d, (m) => { m.key = 'MIIB'; }), /« key » présent/);
    mut('update-url', (d) => man(d, (m) => { m.update_url = 'https://exemple.test/maj.xml'; }), /update_url/);
    mut('autorisation-sans-usage', (d) => man(d, (m) => { m.permissions = [...m.permissions, 'history']; }), /« history » : aucun usage/);
    mut('autorisation-plus-utilisee', (d) => { for (const f of fs.readdirSync(d).filter((x) => /\.js$/.test(x))) { const p = path.join(d, f); const t = fs.readFileSync(p, 'utf8'); if (t.includes('requestKeepAwake')) fs.writeFileSync(p, t.split('requestKeepAwake').join('demanderEveil')); } }, /« power » : le code ne s’en sert plus/);
    mut('hote-inutile', (d) => man(d, (m) => { m.host_permissions = [...m.host_permissions, 'https://*.exemple-inutile.test/*']; }), /exemple-inutile\.test.*ni le code/);
    mut('dossier', () => {}, /manifest\.json doit être À LA RACINE/);
    mut('csp-eval', (d) => man(d, (m) => { m.content_security_policy = { extension_pages: "script-src 'self' 'unsafe-eval'; object-src 'self'" }; }), /CSP/);
    mut('resume-long', (d) => man(d, (m) => { m.description = 'x'.repeat(133); }), /132 caractères/);
    // Une justification retirée d'une fiche ⇒ rouge (texte remplacé EN MÉMOIRE : rien n'est écrit dans le dépôt).
    {
      const avant = fs.readFileSync(path.join(RACINE, 'docs', 'web-store', 'fiche-en.md'), 'utf8');
      const vu = W.verifierPaquet(buf, { textesFiches: { 'fiche-en.md': avant.split('`power`').join('power') } }).erreurs.some((x) => /« power » sans justification dans fiche-en\.md/.test(x));
      dit(vu, 'D mutation « justification de power retirée de fiche-en.md » ⇒ la vérification rougit');
      // Un site facultatif RÉELLEMENT demandé par le paquet vérifié (kops.gg sort du paquet de la boutique) ; aucun ⇒ un site obligatoire.
      const mH = JSON.parse(W.lireZip(buf)['manifest.json'].toString('utf8')), cible = (mH.optional_host_permissions || [])[0] || mH.host_permissions[0];
      const vuH = W.verifierPaquet(buf, { textesFiches: { 'fiche-fr.md': fs.readFileSync(path.join(RACINE, 'docs', 'web-store', 'fiche-fr.md'), 'utf8').split('`' + cible + '`').join('retiré') } }).erreurs.some((x) => x.includes(`${cible} sans justification dans fiche-fr.md`));
      dit(vuH, `D mutation « ${cible} non justifié dans fiche-fr.md » ⇒ la vérification rougit`);
    }
  }

  // ── E. Jamais un lien mort dans l'app ──
  {
    const lien = fs.readFileSync(path.join(RACINE, 'src', 'extensionLien.js'), 'utf8');
    const m = /export const EXTENSION_STORE_URL\s*=\s*'([^']*)'/.exec(lien);
    const L = await import(path.join(RACINE, 'src', 'extensionLien.js'));
    dit(!!m && (m[1] === '' || L.ficheStoreValide(m[1])), 'E EXTENSION_STORE_URL : vide (pas encore publiée ⇒ le zip) ou une fiche bien formée', m ? JSON.stringify(m[1]) : 'constante introuvable');
    const bonne = 'https://chromewebstore.google.com/detail/vrm-outil-du-revendeur/abcdefghijklmnopabcdefghijklmnop';
    const mauvaises = ['https://chromewebstore.google.com/detail/vrm/abc', 'http://chromewebstore.google.com/detail/vrm/abcdefghijklmnopabcdefghijklmnop', 'https://evil.example/detail/vrm/abcdefghijklmnopabcdefghijklmnop', 'https://chromewebstore.google.com/detail/vrm/<identifiant>', 'https://chromewebstore.google.com/detail/vrm/abcdefghijklmnopabcdefghijklmnoz', ' ', 'à coller'];
    dit(L.lienAjouterExtension(bonne) === bonne && L.ajoutParBoutique(bonne) === true, 'E une fiche bien formée ⇒ « Ajouter l’extension » mène à la boutique');
    const fuites = mauvaises.filter((u) => L.lienAjouterExtension(u) !== '/VRM-extension.zip' || L.ajoutParBoutique(u));
    dit(fuites.length === 0, 'E une adresse mal recopiée ⇒ le zip, jamais un lien mort', fuites.join(' · '));
    dit(L.lienAjouterExtension() === (m && m[1] ? m[1] : '/VRM-extension.zip'), 'E aujourd’hui : ' + L.lienAjouterExtension());
    const servis = fs.readFileSync(path.join(RACINE, 'src', 'navigateursServis.js'), 'utf8');
    dit(/chrome:\s*ficheStore\(\)/.test(servis), 'E LIENS_BOUTIQUES.chrome passe par la même garde (ficheStore) : Tout va bien ?, Bien démarrer, bandeau « en retard »');
    // La page publique /aide/extension : la même garde, EXÉCUTÉE (une fiche mal formée y donne le zip).
    const aide = fs.readFileSync(path.join(RACINE, 'scripts', 'aide-generer.cjs'), 'utf8');
    const reAide = /\.replace\((\/\^\(\?!https:[^\n]*\$\)\.\*\$\/), ''\)/.exec(aide);
    let aideOk = false;
    if (reAide) { const re = eval(reAide[1]); aideOk = bonne.replace(re, '') === bonne && mauvaises.every((u) => u.replace(re, '') === '' || !/\S/.test(u.replace(re, ''))); }
    dit(aideOk, 'E la page publique /aide/extension (aide-generer.cjs) : la même garde');
  }

  // ── F. Rien ne dépend de l'identifiant de l'extension ──
  {
    const fichiers = [];
    const parcourir = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/^(i18n|node_modules)$/.test(e.name)) parcourir(p); } else if (/\.(c?js|jsx|mjs|json)$/.test(e.name)) fichiers.push(p); } };
    for (const d of ['src', 'api', 'vinted-sync-extension']) parcourir(path.join(RACINE, d));
    const enDur = [];
    for (const p of fichiers) {
      const t = fs.readFileSync(p, 'utf8');
      if (/chrome-extension:\/\/[a-p]{32}/.test(t) || /sendMessage\(\s*['"`][a-p]{32}['"`]/.test(t) || /['"`][a-p]{32}['"`]/.test(t.replace(/sha|hash|md5/gi, ''))) enDur.push(path.relative(RACINE, p));
    }
    dit(enDur.length === 0, 'F aucun identifiant d’extension écrit en dur (app, serveur, extension) : celui de la boutique sera accepté comme celui du « non empaqueté »', enDur.join(', '));
    const pont = W.sansCommentaires(fs.readFileSync(path.join(SRC, 'bridge.js'), 'utf8'));
    dit(/__vmr:\s*'ready'[^)]*\bid:\s*idExt/.test(pont) && /idExt\s*=\s*\(\(\)\s*=>\s*\{\s*try\s*\{\s*return String\(rt\.id/.test(pont), 'F le pont (bridge.js) annonce l’identifiant de l’extension installée : l’app l’apprend, elle ne le devine pas');
    const cors = await import(path.join(RACINE, 'api', '_lib', 'cors-extension.js'));
    dit(cors.origineAutorisee('chrome-extension://abcdefghijklmnopabcdefghijklmnop') && cors.origineAutorisee('chrome-extension://ponmlkjihgfedcbaponmlkjihgfedcba') && !cors.origineAutorisee('https://evil.example'), 'F le serveur admet toute origine d’extension (boutique comme non empaquetée), jamais un site tiers');
    const man = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
    dit(!('key' in man) && JSON.stringify((man.externally_connectable || {}).matches) === JSON.stringify(['https://vrm.center/*']), 'F manifeste sans « key » ; externally_connectable = l’origine de l’app (vrm.center), pas un identifiant');
  }

  // ── H. (28 déc.) Le clic par clic de Julien (docs/web-store/SOUMETTRE.md) est fait des fiches, et chaque image a la taille exigée ──
  {
    const S = require('./soumettre-web-store.cjs');
    let disque = null; try { disque = fs.readFileSync(S.SORTIE, 'utf8'); } catch (_) {}
    let page = null, err = ''; try { page = S.fabriquer(); } catch (e) { err = String(e && e.message || e); }
    dit(page !== null && disque === page, 'H SOUMETTRE.md = ce que scripts/soumettre-web-store.cjs fabrique des fiches (aucun texte recopié à la main)', err || (disque === null ? 'fichier absent' : ''));
    dit(page !== null && !/ABSENTE/.test(page), 'H chaque image nommée dans SOUMETTRE.md existe');
    const fiches = Object.fromEntries(['fr', 'en', 'es', 'it', 'de'].map((l) => [l, fs.readFileSync(path.join(RACINE, 'docs', 'web-store', `fiche-${l}.md`), 'utf8')]));
    const mDesc = (() => { try { return S.fabriquer({ fiches: { ...fiches, fr: fiches.fr.replace('VRM aide les', 'VRM aidait les') } }) !== disque; } catch (_) { return true; } })();
    dit(mDesc, 'H mutation « description française changée sans refaire SOUMETTRE.md » ⇒ la vérification rougit');
    const mObj = (() => { try { S.fabriquer({ fiches: { ...fiches, en: fiches.en.replace('<!-- objectif -->', '') } }); return false; } catch (_) { return true; } })();
    dit(mObj, 'H mutation « objectif unique absent de la fiche anglaise » ⇒ la fabrication refuse');
    // Les tailles que le Chrome Web Store exige (1280 × 800 pour une capture, 440 × 280, 1400 × 560, icône 128 × 128).
    const IM = path.join(RACINE, 'docs', 'web-store', 'images');
    const attendu = { 'icone-128.png': [128, 128], [S.TUILE]: [440, 280], [S.BANDEAU]: [1400, 560] };
    for (const l of S.LANGUES) for (const c of S.CAPTURES) attendu[`${l}/${c}.png`] = [1280, 800];
    // (1er janv. 2027) Le zip d'images que Julien télécharge = les images, une fois chacune.
    { const Z = require('./web-store-zip-images.cjs'); let z = null; try { z = fs.readFileSync(Z.SORTIE); } catch (_) {}
      dit(!!z && z.equals(Z.fabriquerZip()) && Z.contenu().length === Object.keys(attendu).length, 'H VRM-depot-images.zip = les images de la boutique, rangées par langue', `${Z.contenu().length} images`);
      dit(!!z && !z.equals(Z.fabriquerZip(Z.contenu().slice(1))), 'H mutation « une image manque au zip » ⇒ la vérification rougit'); }
    const fausses = Object.entries(attendu).filter(([f, [w, h]]) => { const t = S.taillePng(path.join(IM, f)); return !t || t[0] !== w || t[1] !== h; }).map(([f]) => f);
    dit(!fausses.length, `H les ${Object.keys(attendu).length} images de la boutique (5 langues) ont la taille exigée par le Chrome Web Store`, fausses.join(', '));

    // (1er janv. 2027) AUCUN ÉCRAN VIDE dans les captures : avant, la boutique montrait « Aucun meuble », « Aucun bordereau à
    // imprimer », « Bénéfice — ». captures.json porte les textes VISIBLES de chaque image, relevés par le fabricant au moment
    // de la photo, et l'empreinte du PNG : une image changée sans lui ⇒ rouge.
    const { trouverVides } = require('./_boutique-vides.cjs');
    const empreinte = (f) => { try { return require('crypto').createHash('sha256').update(fs.readFileSync(path.join(IM, f))).digest('hex').slice(0, 16); } catch (_) { return null; } };
    let releve = {}; try { releve = JSON.parse(fs.readFileSync(path.join(IM, 'captures.json'), 'utf8')); } catch (_) {}
    const juger = (r) => S.LANGUES.flatMap((l) => S.CAPTURES.flatMap((c) => {
      const k = `${l}/${c}.png`, x = r[k];
      if (!x || !Array.isArray(x.textes) || x.textes.length < 10) return [`${k} : textes pas relevés`];
      if (x.png !== empreinte(k)) return [`${k} : l'image n'est plus celle qui a été relevée`];
      const v = trouverVides(x.textes);
      if (String(x.titre || '').trim().split(/\s+/).length > 6) return [`${k} : titre trop long (${x.titre})`];
      if (!(x.zoom >= 1.15)) return [`${k} : texte trop petit (agrandi ${x.zoom} fois)`];
      return v.length ? [`${k} : écran vide (${v.join(' / ')})`] : [];
    }));
    const vides = juger(releve);
    dit(!vides.length, 'H aucune capture de la boutique ne montre un écran vide ; titres courts, texte agrandi, image = celle relevée', vides.slice(0, 5).join(' · '));
    const muter = (f) => { const r = JSON.parse(JSON.stringify(releve)); try { f(r['fr/' + S.CAPTURES[1] + '.png']); } catch (_) {} return juger(r).length > vides.length; };
    dit(muter((x) => x.textes.push('Aucun bordereau à imprimer')) && muter((x) => x.textes.push('—')) && muter((x) => x.textes.push('0 €')), 'H mutation « un écran vide photographié » ⇒ la vérification rougit');
    dit(muter((x) => { x.png = 'autre'; }) && muter((x) => { x.textes = []; }), 'H mutation « image remplacée sans relevé » ⇒ la vérification rougit');
    // Les règles de texte de Google : 132 caractères pour le résumé, pas de mot-clé répété, pas plus de 5 marques, aucune affiliation laissée croire.
    const MARQUES = ['Vinted', 'eBay', 'Leboncoin', 'Vestiaire Collective'];
    const INDEPENDANT = { fr: /ni affilié à Vinted ou eBay/, en: /neither affiliated with Vinted or eBay/, es: /No está afiliada a Vinted ni a eBay/, it: /Non è affiliato a Vinted o eBay/, de: /weder mit Vinted oder eBay verbunden/ };
    const FERMES = /leboncoin|vestiaire|\*\.amazonaws\.com/i;
    const TOUJOURS = { fr: /CE QUI EST TOUJOURS ACTIF/, en: /WHAT IS ALWAYS ON/, es: /SIEMPRE ACTIVO/, it: /SEMPRE ATTIVO/, de: /IMMER AKTIV/ };
    const jugerTexte = (F) => S.LANGUES.flatMap((l) => {
      const r = S.bloc(F[l], 'resume') || '', d = S.bloc(F[l], 'description') || '', out = [];
      if (!r || [...r].length > 132) out.push(`${l} : résumé ${[...r].length} caractères`);
      for (const m of MARQUES) { const n = (r + '\n' + d).split(m).length - 1; if (n > 5) out.push(`${l} : « ${m} » ${n} fois`); }
      if (FERMES.test(r + d)) out.push(`${l} : un site fermé est cité`);
      if (!TOUJOURS[l].test(d)) out.push(`${l} : le masquage « vendue ailleurs », toujours actif, n'est pas dit`);
      if (!INDEPENDANT[l].test(d)) out.push(`${l} : indépendance de Vinted et eBay pas dite`);
      if (/vintex|bleam|vtools|clemz|resoled/i.test(r + d)) out.push(`${l} : un concurrent est nommé`);
      return out;
    });
    // (1er janv. 2027) Ce qui demande une offre est dit, avec l'offre que la RÈGLE DU SERVEUR exige ; aucun achat promis.
    const PR = await import('../api/_lib/plan-regle.js');
    const ouvre = (g) => PR.OFFRES_VENDUES.find((x) => PR.decisionGeste(PR.regleVentes({ plan: x }), 'vinted', g).ok);
    const jugerOffres = (F) => S.LANGUES.filter((l) => { const d = S.bloc(F[l], 'description') || '', li = d.split('\n').find((x) => x.includes('vrm.center/tarifs')) || ''; const [s, p] = [li.indexOf('Starter'), li.indexOf('Pro')]; return !(s > 0 && p > s && li.indexOf('Kops') > 0) || /Tout VRM/.test(d); });
    dit(ouvre('masquer') === 'extension' && ouvre('auto') === 'extension' && ouvre('kops') === 'pro', 'H la règle du serveur : automatismes et masquage dès Starter, Kops et Souk dès Pro', [ouvre('masquer'), ouvre('auto'), ouvre('kops')].join(' '));
    dit(!jugerOffres(fiches).length, 'H chaque fiche dit ce qui demande Starter et ce qui demande Pro', jugerOffres(fiches).join(' '));
    dit(jugerOffres({ ...fiches, fr: fiches.fr.replace('commencent à Starter', 'sont pour tous') }).length > 0, 'H mutation « une fiche tait l\'offre des automatismes » ⇒ la vérification rougit');
    // (1er janv. 2027) COMMENT l'extension agit est dit, sans rien cacher : requêtes de la page, pauses au hasard, plafond par heure,
    // arrêt à une vérification, ancienne annonce supprimée, offres et prix sans redemander — 5 descriptions et l'examinateur.
    const AVEUX = {
      fr: [/requêtes envoyées depuis la page/, /tirées au hasard/, /plafond par heure/, /demande une vérification, ils s'arrêtent/, /supprime l'ancienne/, /sans te redemander/, /refuser ou contre-proposer/, /baisser un prix selon/, /masquer ou supprimer/],
      en: [/requests sent from the site's page/, /random length/, /hourly cap/, /asks for a verification, they stop/, /deletes the old listing/, /without asking you again/, /decline or counter/, /lower a price by/, /hide or delete/],
      es: [/solicitudes enviadas desde la página/, /al azar/, /límite por hora/, /pide una verificación, se detienen/, /elimina el anuncio antiguo/, /sin volver a preguntarte/, /rechazar o contraofertar/, /bajar un precio según/, /ocultar o eliminar/],
      it: [/richieste inviate dalla pagina/, /casuali/, /limite orario/, /chiede una verifica, si fermano/, /elimina il vecchio annuncio/, /senza richiederti conferma/, /rifiutare o fare una controfferta/, /abbassare un prezzo secondo/, /nascondere o eliminare/],
      de: [/Anfragen, die von der/, /zufällige Pausen/, /Obergrenze pro Stunde/, /Überprüfung, stoppen sie/, /löscht die alte Anzeige/, /ohne erneute Rückfrage/, /Gegenangebot/, /Preis nach deiner Regel senken/, /verbergen oder löschen/],
      test: [/requests from the Vinted page/, /random length/, /hourly cap/, /stop if Vinted asks for a verification/, /old listing is deleted/, /without further confirmation/, /accept, decline or counter offers/, /lower prices/],
      'test-court': [/requests sent from the open page/, /random pauses/, /hourly cap/, /stop if Vinted asks for a verification/, /old listing deleted/, /run unattended/, /lower prices/],
    };
    const jugerAveux = (F) => Object.entries(AVEUX).flatMap(([l, R]) => { const d = (l.startsWith('test') ? S.bloc(F.en, l) : S.bloc(F[l], 'description')) || ''; return R.filter((r) => !r.test(d)).map((r) => `${l} : ${r}`); });
    dit(!jugerAveux(fiches).length, 'H les 5 descriptions et l\'examinateur disent comment l\'extension agit : requêtes de la page, pauses au hasard, plafond, arrêt, suppression à la republication', jugerAveux(fiches).slice(0, 4).join(' · '));
    dit(jugerAveux({ ...fiches, fr: fiches.fr.replace('tirées au hasard', 'raisonnables') }).length === 1 && jugerAveux({ ...fiches, en: fiches.en.replace('without further confirmation', '') }).length === 1, 'H mutation « un fonctionnement adouci ou tu » ⇒ la vérification rougit');
    dit([...(S.bloc(fiches.en, 'test-court') || '')].length <= 500 && S.LANGUES.every((l) => [...(S.bloc(fiches[l], 'description') || '')].length <= 16000), 'H description ≤ 16 000 caractères, instructions courtes ≤ 500');
    const texteKo = jugerTexte(fiches);
    dit(!texteKo.length, 'H textes des 5 langues : résumé ≤ 132, aucune marque répétée plus de 5 fois, aucun site fermé cité, ce qui est toujours actif dit, indépendance dite, aucun concurrent', texteKo.join(' · '));
    // Ce que Julien colle (SOUMETTRE.md) et ce que le paquet demande disent la même chose, dans les deux sens.
    const collable = (page || '').split('\n## 9. ')[0];   // les écrans de Google (étapes 1 à 8) ; l'étape 9 parle à Julien, rien ne s'y copie
    dit(!FERMES.test(collable) && !FERMES.test(JSON.stringify(Object.values(releve).map((x) => [x.titre, x.textes]))), 'H ni SOUMETTRE.md ni les images ne citent Leboncoin, Vestiaire ou tout Amazon', (FERMES.exec(collable) || [''])[0]);
    const OUTILS = /kops|souk/i, montres = (r) => Object.entries(r).filter(([, x]) => OUTILS.test(JSON.stringify([x.titre, x.textes]))).map(([n]) => n);
    dit(!montres(releve).length, 'H aucune image ne montre Kops ni Souk', montres(releve).join(', '));
    dit(montres({ x: { titre: '', textes: ['Kops'] } }).length === 1, 'H mutation « une image montre Kops » ⇒ la vérification rougit');
    const tus = (m) => [...(m.host_permissions || []), ...(m.optional_host_permissions || [])].filter((h) => !collable.includes(h));
    const manStore = JSON.parse(W.lireZip(buf)['manifest.json'].toString('utf8'));
    dit(!tus(manStore).length, 'H chaque site demandé par le paquet de la boutique est justifié dans SOUMETTRE.md (sinon : le retirer du paquet)', tus(manStore).join(' '));
    dit(tus({ optional_host_permissions: ['https://exemple.invalid/*'] }).length === 1, 'H mutation « un site demandé sans justification collable » ⇒ la vérification rougit');
    dit(manStore.version !== S.ANCIEN_PAQUET, `H le paquet n'est pas l'ancien ${S.ANCIEN_PAQUET}, à ne jamais déposer`, manStore.version);
    const mT = (f) => jugerTexte({ ...fiches, fr: f(fiches.fr) }).length > texteKo.length;
    dit(mT((t) => t.replace('CE QUE TU VOIS', 'Vinted Vinted Vinted')) && mT((t) => t.replace('ni affilié à', 'partenaire de')) && mT((t) => t.replace('À SAVOIR AVANT', 'Leboncoin : bientôt\nÀ SAVOIR AVANT')) && mT((t) => t.replace('CE QUI EST TOUJOURS ACTIF', 'TOUT EST ÉTEINT')), 'H mutation « mot-clé répété, affiliation, site fermé cité, masquage tu » ⇒ la vérification rougit');
  }

  // ── G. Le paquet dézippé se charge dans Chromium ──
  {
    const dossier = path.join(tmp, 'charge');
    fs.mkdirSync(dossier, { recursive: true });
    execFileSync('unzip', ['-q', W.ZIP_PUBLIC, '-d', dossier]);
    let chromium = null; try { ({ chromium } = require('playwright')); } catch (_) {}
    const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : ''));
    if (!chromium || !exe) { dit(false, 'G chargement dans Chromium', 'playwright ou Chromium absent — pas su ne vaut pas « se charge »'); return; }
    // Un essai : charger, ouvrir la fenêtre de l'icône (elle parle au service worker, donc le RÉVEILLE s'il dort), puis
    // trouver le service worker vivant. Deux essais au plus (machine chargée : un premier démarrage de ~5 Mo de code peut
    // dépasser l'attente) ; le résultat dit lequel a réussi — jamais un vert sans service worker vivant.
    const essai = async (n) => {
      const res = { n };
      const c = await chromium.launchPersistentContext(path.join(tmp, 'profil-' + n), { executablePath: exe, headless: true, ignoreDefaultArgs: ['--disable-extensions'],
        // Aucune requête ne sort : tout passe par un « proxy » local mort (le service worker n'est pas vu par les routes de
        // Playwright ; mesuré le 15 déc. : sans lui, ses lectures de vrm.center partaient). Chargé par le protocole
        // (`Extensions.loadUnpacked`) SEULEMENT : avec `--load-extension` en plus, Chrome recharge le dossier et le premier
        // service worker meurt (l'évaluation attendait pour toujours, une fois sur deux).
        args: ['--enable-unsafe-extension-debugging', '--no-sandbox', '--use-angle=swiftshader', '--proxy-server=http://127.0.0.1:9', '--proxy-bypass-list=<-loopback>', '--host-resolver-rules=MAP * ~NOTFOUND'] });
      await c.route('**/*', (r) => r.abort());
      try {
        const cdp = await c.browser().newBrowserCDPSession();
        const charge = await cdp.send('Extensions.loadUnpacked', { path: dossier });
        res.id = String(charge && charge.id || '');
        const pg = await c.newPage();
        res.erreursPage = [];
        pg.on('pageerror', (e) => res.erreursPage.push(String(e).slice(0, 160)));
        await pg.goto(`chrome-extension://${res.id}/popup.html`).catch((e) => res.erreursPage.push('ouverture : ' + String(e).slice(0, 120)));
        await pg.waitForTimeout(1500);
        res.corps = await pg.evaluate(() => document.body ? document.body.innerText.length : 0).catch(() => 0);
        let w = null;
        for (const t0 = Date.now(); !w && Date.now() - t0 < 30000;) {   // background.js pèse ~5 Mo
          for (const sw of c.serviceWorkers().filter((x) => x.url().startsWith('chrome-extension://' + res.id + '/')).reverse()) {
            const r = await Promise.race([sw.evaluate(() => (globalThis.chrome && chrome.storage && typeof CODE_VERSION === 'string') ? { v: chrome.runtime.getManifest().version, code: CODE_VERSION, id: chrome.runtime.id } : null).catch(() => null), new Promise((ok) => setTimeout(() => ok(null), 5000))]);
            if (r) { w = r; break; }
          }
          if (!w) { await pg.reload().catch(() => {}); await new Promise((ok) => setTimeout(ok, 500)); }
        }
        res.worker = w;
      } finally { await c.close().catch(() => {}); }
      return res;
    };
    let r = await essai(1);
    if (!r.worker) r = await essai(2);
    dit(/^[a-p]{32}$/.test(r.id || ''), 'G Chromium accepte le paquet (manifest.json à la racine) et lui donne un identifiant', r.id);
    dit(!!r.worker, `G le service worker (background.js) démarre et vit (essai ${r.n})`);
    if (r.worker) dit(r.worker.v === infos.version && r.worker.code === infos.version && r.worker.id === r.id, `G il tourne en ${r.worker.v} (CODE_VERSION ${r.worker.code}), sous l’identifiant donné par le navigateur`, JSON.stringify(r.worker));
    dit((r.erreursPage || []).length === 0 && r.corps > 0, 'G la fenêtre de l’icône (popup.html) s’ouvre sans erreur JavaScript', (r.erreursPage || []).join(' · '));
  }
})().catch((e) => { dit(false, 'audit-web-store : erreur', String(e && e.stack || e).slice(0, 400)); }).finally(() => {
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  console.log(ko ? `\n❌ audit-web-store : ${ko} rouge(s).` : '\n✅ audit-web-store : le paquet du Chrome Web Store est le code servi, conforme, et l’app ne dépend ni de son lien ni de son identifiant.');
  process.exit(ko ? 1 : 0);
});
