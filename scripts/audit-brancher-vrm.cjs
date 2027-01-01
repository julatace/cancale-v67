#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « BRANCHER VRM » (1er déc., lot brancher-vrm) — UN état, juste, et aucune entrée morte
// ═══════════════════════════════════════════════════════════════════════════
// Julien : une app qu'un débutant comprend en 3 secondes. Quatre écrans parlaient du branchement et se
// contredisaient (« Lié » à côté de quatre étapes « pas encore » ; « Tout est à jour » à côté de « Pour agir, ouvre
// VRM sur ton ordinateur »). Cet audit EXÉCUTE la règle pure src/brancher/etatBrancher.js sur la VRAIE
// src/extension/peutFaire.js et vérifie :
//   A. les cinq états globaux (rien installé · installé non connecté · connecté sans compte ouvert · tout prêt ·
//      pas su), le téléphone, la vérification, « Tout arrêter », eBay délié, l'étape facultative ;
//   B. L'INVARIANT, sur des milliers de combinaisons tirées au hasard (graine fixe) : le verdict n'est JAMAIS « prêt »
//      si une étape requise est « à faire », « pas su » ou « en cours » ; il nomme toujours la PREMIÈRE étape pas faite ;
//   C. chaque phrase produite existe dans les cinq langues ;
//   D. les écrans : plus de « Lié » à côté du pas-à-pas, plus de « Tout est à jour » dans le panneau d'état, le même
//      état dans « Brancher VRM » et « Mes comptes », la feuille pas à pas d'« Ordinateur serveur », « ce qui va bien »
//      replié dans « Tout va bien ? », aucune couleur d'accent (orange, ambre, bleu, violet) ;
//   N. la navigation : chaque route du sujet (extension, adistance, vintedaccounts, serveur, connexions) est MONTÉE, et
//      chaque appel de navigation qui y mène vise un écran monté ; le nombre d'écrans montés ne baisse pas.
//
//   node scripts/audit-brancher-vrm.cjs                  tout
//   node scripts/audit-brancher-vrm.cjs --mutation=NOM   une règle réaffaiblie (doit rougir)
//   node scripts/audit-brancher-vrm.cjs --prouve         chaque mutation doit rougir
//   node scripts/audit-brancher-vrm.cjs --arbre=DOSSIER  juge un autre arbre (git archive <avant> | tar -x -C DOSSIER)
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  'requises': ['for (const cle of ETAPES_REQUISES) {', 'for (const cle of []) {'],
  'passu-vaut-fait': ["if (!e || e.etat === 'lecture') return { code: 'lecture', etape: cle };\n    if (e.etat === 'passu') return { code: 'passu', etape: cle, raison: e.raison, geste: e.geste, vars: e.vars };\n    if (e.etat !== 'fait')", "if (!e) return { code: 'lecture', etape: cle };\n    if (e.etat === 'afaire')"],
  'fraicheur': ['(lu && maintenant - lu < LECTURE_FRAICHE_MS)', '(lu)'],
  'verification': ["if (c.site === 'vinted' && VERIFS.has(code)) return", 'if (false) return'],
  'ordi-muet': ['const vive = autres.find((a) => a.vivante);', 'const vive = autres[0];'],
  'tout-arrete': ["if (arret) return { code: 'afaire'", "if (false) return { code: 'afaire'"],
  'ebay-delie': ["if (c.delie) return { etat: 'delie'", "if (false) return { etat: 'delie'"],
  'facultatif': ["export const ETAPES_REQUISES = ['installer', 'connecter', 'comptes'];", "export const ETAPES_REQUISES = ['installer', 'connecter', 'comptes', 'serveur'];"],
  'lus-passu': ["if (c.site === 'vinted' && f.lusSu === false && !lu) return { etat: 'passu'", "if (false) return { etat: 'passu'"],
};

const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 400) : ''}`); };
const lire = (rel) => { try { return fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { return null; } };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };

(async () => {
  const srcPeut = lire('src/extension/peutFaire.js');
  let srcRegle = lire('src/brancher/etatBrancher.js');
  dit(!!srcPeut, 'la règle de l’extension existe : src/extension/peutFaire.js');
  dit(!!srcRegle, 'la règle du branchement existe : src/brancher/etatBrancher.js (UN état global calculé)');
  if (!srcPeut) fin();
  // Sans la règle (le code d'avant), les sections A–C ne peuvent pas tourner ; D et N jugent quand même les écrans.
  if (!srcRegle) srcRegle = 'export const ABSENTE = true;';
  if (mut) {
    const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue : ' + mut); process.exit(2); }
    if (!srcRegle.includes(m[0])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
    srcRegle = srcRegle.replace(m[0], m[1]);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-brancher-'));
  fs.writeFileSync(path.join(dir, 'peutFaire.mjs'), srcPeut);
  fs.writeFileSync(path.join(dir, 'etatBrancher.mjs'), srcRegle);
  let P, R;
  try { P = await import(pathToFileURL(path.join(dir, 'peutFaire.mjs')).href); R = await import(pathToFileURL(path.join(dir, 'etatBrancher.mjs')).href); }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }

  const app = lire('src/App.jsx') || '';
  const regleLa = !R.ABSENTE;
  const ATT = (app.match(/const EXT_ATTENDUE = '([\d.]+)'/) || [])[1] || '5.476.0';
  const capsTxt = (app.match(/const EXT_CAPACITES = (\{[^\n]*\});/) || [])[1];
  const CAPS = capsTxt ? Function(`return (${capsTxt});`)() : {};
  const T0 = Date.UTC(2026, 11, 1, 14, 0, 0);
  const H = 3600000;
  const A = '111', B = '222';
  const jauge = (o = {}) => ({ n: 0, max: 50, pourApp: 45, plein: false, prudence: null, repartA: null, nJour: 0, maxJour: 200, captcha: null, arret: null, ...o });
  // Un ordinateur où tout va bien : extension à jour ici, connectée à CE compte VRM, compte A ouvert, B lu il y a 3 h.
  const base = (fn) => {
    const f = {
      maintenant: T0, attendue: ATT, capacites: CAPS, telephone: false, brancheEnCours: false, moi: { id: 'u-moi', email: 'moi@exemple.fr' },
      ext: { present: true, appelsFinis: true, installeeIci: false, version: ATT, plusieurs: null, perime: false,
        etat: { ok: true, vrm: { connecte: true, user_id: 'u-moi', email: 'moi@exemple.fr' }, vinted: { uid: A, login: 'boutique_a' },
          ici: { v: 1, appareil: 'aaaaaaaaaaaaaaaa', onglets: { vinted: 1, leboncoin: 0, vestiaire: 0 }, comptesOnglets: [A], vus: { vinted: { [A]: T0 - 3 * 60000 } }, verrou: null, ouverture: null } } },
      relais: { niveau: 'hors' },
      appareils: [],
      comptes: { vinted: [{ id: A, nom: 'boutique_a' }, { id: B, nom: 'atelier_b' }], leboncoin: [], vestiaire: [] },
      lus: { vinted: { [A]: T0 - 3 * 60000, [B]: T0 - 3 * H } },
      jauges: { [A]: jauge(), [B]: jauge() }, reprises: {}, toutArrete: null,
      listes: { vinted: [{ vinted_user_id: A }, { vinted_user_id: B }], leboncoin: [], vestiaire: [], ebay: [] },
      lusSu: true, serveur: [],
    };
    return (fn && fn(f)) || f;
  };
  const etat = (fn) => { const f = base(fn); return R.etatBrancher(P.pageExtension(f), f); };
  const resume = (e) => JSON.stringify({ g: e.global, et: e.etapes.map((x) => `${x.cle}:${x.etat}:${x.raison}`) });
  const toutes = [];
  const garder = (e) => { toutes.push(e); return e; };

  if (regleLa) {
  // ── A. Les états globaux ─────────────────────────────────────────────────────
  let e = garder(etat());
  dit(e.global.code === 'pret' && e.global.vars.n === 2 && e.etapes.slice(0, 3).every((x) => x.etat === 'fait'), 'A1 tout prêt : « Prêt : 2 comptes branchés », les trois étapes requises faites', resume(e));
  dit(e.etapes[3].etat === 'facultatif' && e.global.code === 'pret', 'A2 sans ordinateur allumé : l’étape 4 est « facultatif » et ne bloque pas « prêt »', resume(e));
  e = garder(etat((f) => { f.ext = { present: false, appelsFinis: true, installeeIci: false, etat: undefined }; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'installer' && e.global.geste === 'installer' && e.etapes[1].etat !== 'fait', 'A3 rien installé : « À faire : installe l’extension », bouton Installer', resume(e));
  e = garder(etat((f) => { f.ext.etat.vrm = { connecte: false }; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'connecter' && e.global.geste === 'brancher' && e.etapes[0].etat === 'fait', 'A4 installé non connecté : « À faire : connecte l’extension »', resume(e));
  e = garder(etat((f) => { f.ext.etat.vrm = { connecte: true, user_id: 'u-autre', email: 'autre@exemple.fr' }; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'connecter', 'A5 connectée à un AUTRE compte VRM : jamais « prêt »', resume(e));
  e = garder(etat((f) => { f.ext.etat.vinted = null; f.ext.etat.ici.vus = {}; f.lus = { vinted: {} }; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'comptes' && e.global.raison === 'aouvrir' && e.global.vars.compte === 'boutique_a', 'A6 connecté, aucun compte lu : « À faire : ouvre le compte boutique_a »', resume(e));
  e = garder(etat((f) => { f.lus.vinted[B] = T0 - 30 * H; }));
  dit(e.global.code === 'afaire' && e.global.vars.compte === 'atelier_b', 'A7 un compte lu il y a 30 h (plus de 24 h, règle « En ligne ») : à ouvrir, jamais « prêt »', resume(e));
  e = garder(etat((f) => { f.ext = { present: true, appelsFinis: true, version: ATT, etat: null }; }));
  dit(e.global.code === 'passu' && e.global.etape === 'installer', 'A8 extension muette : « Pas su : l’extension » (jamais prêt, jamais « à installer »)', resume(e));
  e = garder(etat((f) => { f.ext.etat.vrm = { connecte: null }; }));
  dit(e.global.code === 'lecture', 'A9 connexion en cours de vérification : « Je vérifie… », jamais prêt', resume(e));
  e = garder(etat((f) => { f.lus = { vinted: {} }; f.lusSu = false; f.ext.etat.ici.vus = {}; f.ext.etat.vinted = null; }));
  dit(e.global.code === 'passu' && e.global.etape === 'comptes', 'A10 dates de lecture pas lues : « Pas su : tes comptes » (jamais « à ouvrir » sur un pas su)', resume(e));
  e = garder(etat((f) => { f.listes.leboncoin = null; }));
  dit(e.global.code === 'passu' && e.global.etape === 'comptes', 'A11 liste Leboncoin pas lue : « pas su », jamais prêt', resume(e));
  e = garder(etat((f) => { f.listes.ebay = undefined; }));
  dit(e.global.code === 'lecture', 'A12 liste eBay en cours de lecture : « Je vérifie… », jamais prêt', resume(e));
  e = garder(etat((f) => { f.jauges[A] = jauge({ captcha: T0 - 60000 }); }));
  dit(e.global.code === 'afaire' && e.global.raison === 'verif' && e.global.geste === 'reprendre', 'A13 vérification Vinted (captcha) : « À faire : reprends boutique_a »', resume(e));
  e = garder(etat((f) => { f.toutArrete = { on: true, at: T0 - 60000 }; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'arret', 'A14 « Tout arrêter » allumé : « À faire : reprends les actions », jamais prêt', resume(e));
  e = garder(etat((f) => { f.listes.ebay = [{ ref: 'e1', nom: 'boutique_ebay', delie: true }]; }));
  dit(e.global.code === 'afaire' && e.global.raison === 'delie' && e.global.geste === 'relier-ebay', 'A15 eBay délié : « À faire : relie boutique_ebay »', resume(e));
  e = garder(etat((f) => { f.listes.ebay = [{ ref: 'e1', nom: 'boutique_ebay', delie: false }]; }));
  dit(e.global.code === 'pret' && e.global.vars.n === 3, 'A16 eBay relié : compté parmi les comptes branchés (3)', resume(e));
  e = garder(etat((f) => { f.comptes.vinted = []; f.listes.vinted = []; }));
  dit(e.global.code === 'afaire' && e.global.raison === 'aucun', 'A17 aucun compte : « À faire : ouvre Vinted », jamais « prêt : 0 compte »', resume(e));
  e = garder(etat((f) => { f.serveur = [{ code: 'pret', compte: A, appareil: 'p1' }]; }));
  dit(e.etapes[3].etat === 'fait' && e.etapes[3].n === 1 && e.global.code === 'pret', 'A18 un profil d’ordinateur allumé prêt : l’étape 4 est faite', resume(e));
  e = garder(etat((f) => { f.serveur = [{ code: 'pret', compte: A }]; f.ext = { present: false, appelsFinis: true, etat: undefined }; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'installer', 'A19 l’étape 4 faite ne rend JAMAIS « prêt » à elle seule', resume(e));
  // Le téléphone : pas d'extension ici, l'état vient du relais ou des navigateurs du compte.
  const tel = (fn) => etat((f) => { f.telephone = true; f.ext = { present: false, appelsFinis: true, etat: undefined }; f.relais = { niveau: 'hors' }; return fn ? fn(f) : f; });
  e = garder(tel((f) => { f.appareils = []; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'installer' && e.global.geste === 'ordinateur', 'A20 téléphone, aucune extension nulle part : « À faire : installe-la sur ton ordinateur »', resume(e));
  e = garder(tel((f) => { f.appareils = [{ id: 'p', nom: 'Chrome · Mac', ver: ATT, atMs: T0 - 2 * H, vus: { vinted: { [A]: T0 - 2 * H, [B]: T0 - 2 * H } } }]; }));
  dit(e.global.code === 'pret' && e.etapes[0].raison === 'ailleurs' && e.etapes[1].raison === 'ailleurs', 'A21 téléphone, extension vivante sur l’ordinateur, comptes lus : « prêt » (la même règle que l’ordinateur)', resume(e));
  e = garder(tel((f) => { f.appareils = [{ id: 'p', nom: 'Chrome · Mac', ver: ATT, atMs: T0 - 50 * H, vus: {} }]; f.lus = { vinted: {} }; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'connecter' && e.global.raison === 'eteint', 'A22 téléphone, ordinateur muet depuis 50 h : « À faire : rallume ton ordinateur »', resume(e));
  e = garder(tel((f) => { f.appareils = null; }));
  dit(e.global.code === 'passu' && e.global.etape === 'installer', 'A23 téléphone, navigateurs pas lus : « pas su », jamais prêt', resume(e));
  e = garder(tel((f) => { f.relais = { niveau: 'vivant', vinted: { uid: A, login: 'boutique_a' } }; }));
  dit(e.etapes[0].etat === 'fait' && e.etapes[1].etat === 'fait' && e.global.code === 'pret', 'A24 téléphone, relais de l’ordinateur vivant : installée et connectée', resume(e));
  e = garder(tel((f) => { f.relais = { niveau: 'retard' }; }));
  dit(e.global.code === 'afaire' && e.global.geste === 'maj-ordinateur', 'A25 téléphone, ordinateur trop ancien : « À faire : mets à jour ton ordinateur »', resume(e));
  e = garder(etat((f) => { f.ext.version = 'inconnue'; }));
  dit(e.global.code === 'afaire' && e.global.geste === 'mettre-a-jour', 'A26 extension trop ancienne : « À faire : mets l’extension à jour »', resume(e));
  e = garder(etat((f) => { f.ext.plusieurs = ['5.400.0', ATT]; }));
  dit(e.global.code === 'afaire' && e.global.etape === 'installer', 'A27 deux extensions : à faire, jamais prêt', resume(e));
  // Un compte écarté (retiré de ses totaux) n'est ni montré ni compté.
  { const f = base((x) => { x.lus.vinted[B] = T0 - 50 * H; }); const r = R.etatBrancher(P.pageExtension(f), { ...f, ecarte: (s, id) => s === 'vinted' && id === B }); toutes.push(r);
    dit(r.global.code === 'pret' && r.global.vars.n === 1 && !r.comptes.some((c) => c.id === B), 'A28 un compte retiré de ses totaux n’est ni montré ni compté', resume(r)); }

  // ── B. L'INVARIANT, au hasard (graine fixe) ──────────────────────────────────
  let graine = 20261201;
  const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
  const un = (l) => l[Math.floor(hasard() * l.length)];
  let violations = [], premiersFaux = [], n = 0, vus = { pret: 0, afaire: 0, passu: 0, lecture: 0 };
  for (let i = 0; i < 4000; i++) {
    const f = base((x) => {
      x.telephone = hasard() < 0.3;
      const ext = un(['ok', 'absente', 'muette', 'verif', 'vrm', 'autre', 'encours', 'retard', 'plusieurs', 'perime', 'vrmpassu']);
      if (ext === 'absente') x.ext = { present: false, appelsFinis: true, etat: undefined };
      if (ext === 'verif') x.ext = { present: false, appelsFinis: false, etat: undefined };
      if (ext === 'muette') x.ext = { present: true, appelsFinis: true, version: ATT, etat: null };
      if (ext === 'vrm') x.ext.etat.vrm = { connecte: false };
      if (ext === 'autre') x.ext.etat.vrm = { connecte: true, user_id: 'x' };
      if (ext === 'encours') x.ext.etat.vrm = { connecte: null };
      if (ext === 'vrmpassu') x.ext.etat.vrm = null;
      if (ext === 'retard') x.ext.version = '5.1.0';
      if (ext === 'plusieurs') x.ext.plusieurs = ['5.400.0'];
      if (ext === 'perime') x.ext.perime = true;
      if (x.telephone) { x.ext = { present: false, appelsFinis: true, etat: undefined }; x.relais = { niveau: un(['hors', 'vivant', 'retard', 'verif', 'perime']), vinted: hasard() < 0.5 ? { uid: A } : null }; }
      x.appareils = un([undefined, null, [], [{ id: 'p', nom: un(['', 'Chrome · Mac']), ver: ATT, atMs: T0 - un([1, 10, 30, 60]) * H, vus: { vinted: { [A]: T0 - un([1, 30]) * H } } }]]);
      for (const p of ['vinted', 'leboncoin', 'vestiaire', 'ebay']) { const r = hasard(); if (r < 0.08) x.listes[p] = undefined; else if (r < 0.16) x.listes[p] = null; }
      if (hasard() < 0.3) x.listes.ebay = [{ ref: 'e', nom: 'e', delie: hasard() < 0.5 }];
      if (hasard() < 0.3) x.comptes.leboncoin = [{ id: 'l1', nom: 'lbc', ouvert: hasard() < 0.5, lu: hasard() < 0.5 ? T0 - un([1, 30]) * H : null }];
      x.lus.vinted = { [A]: hasard() < 0.7 ? T0 - un([0.1, 5, 23, 25, 90]) * H : undefined, [B]: hasard() < 0.7 ? T0 - un([0.1, 5, 23, 25, 90]) * H : undefined };
      if (hasard() < 0.15) { x.lus = { vinted: {} }; x.lusSu = false; }
      if (hasard() < 0.2) x.ext.etat && x.ext.etat.vinted && (x.ext.etat.vinted = null);
      if (hasard() < 0.1) x.jauges[un([A, B])] = jauge({ captcha: T0 - 1000 });
      if (hasard() < 0.08) x.toutArrete = { on: true, at: T0 };
      x.serveur = un([undefined, null, [], [{ code: 'pret', compte: A }], [{ code: 'captcha', compte: A }]]);
    });
    let r;
    try { r = R.etatBrancher(P.pageExtension(f), f); } catch (err) { violations.push('exception : ' + err.message); continue; }
    n++; vus[r.global.code] = (vus[r.global.code] || 0) + 1;
    const req = r.etapes.filter((x) => R.ETAPES_REQUISES_AUDIT ? true : ['installer', 'connecter', 'comptes'].includes(x.cle));
    const pasFaite = req.find((x) => x.etat !== 'fait');
    if (r.global.code === 'pret' && pasFaite) violations.push(`prêt alors que « ${pasFaite.cle} » est ${pasFaite.etat} — ${resume(r)}`);
    if (r.global.code === 'pret' && f.toutArrete && f.toutArrete.on) violations.push('prêt alors que tout est arrêté');
    if (pasFaite && ['installer', 'connecter', 'comptes'].includes(r.global.etape) && r.global.etape !== pasFaite.cle) premiersFaux.push(resume(r));
    if (r.global.code === 'pret' && !(r.global.vars.n > 0)) violations.push('prêt avec 0 compte branché');
    if (r.etapes[3].etat === 'fait' && r.global.code === 'pret' && pasFaite) violations.push('l’étape facultative a fait passer « prêt »');
    if (toutes.length < 600) toutes.push(r);
  }
  dit(!violations.length && n === 4000, `B1 sur ${n} combinaisons tirées au hasard, JAMAIS « prêt » si une étape requise est à faire, pas sue ou en cours (${vus.pret} prêt · ${vus.afaire} à faire · ${vus.passu} pas su · ${vus.lecture} en cours)`, violations.slice(0, 3).join('\n     '));
  dit(!premiersFaux.length, 'B2 le verdict nomme toujours la PREMIÈRE étape pas faite (jamais une étape plus loin)', premiersFaux.slice(0, 2).join('\n     '));
  dit(vus.pret > 50 && vus.afaire > 50 && vus.passu > 50 && vus.lecture > 50, 'B3 le tirage couvre les quatre verdicts (un contrôle qui ne voit jamais « prêt » ne prouve rien)', JSON.stringify(vus));

  // ── C. Les phrases, dans les cinq langues ────────────────────────────────────
  const cles = new Set();
  for (const r of toutes) {
    const t = R.texteVerdict(r.global); cles.add(t.titre); if (t.bouton) cles.add(t.bouton);
    for (const x of r.etapes) {
      cles.add('br.etape.' + x.cle); cles.add('br.e.' + x.etat);
      if (x.cle === 'comptes') cles.add(x.etat === 'fait' ? 'br.s.comptes.fait' : x.etat === 'lecture' ? 'br.s.lecture' : 'br.s.comptes.' + (x.raison || 'aucun'));
      else if (x.cle !== 'serveur' && x.etat !== 'lecture') cles.add('br.s.' + x.cle + '.' + (x.raison === 'ailleurs' && !(x.vars && x.vars.ou) ? 'ailleursSans' : x.raison));
      if (R.BOUTONS[x.geste]) cles.add(R.BOUTONS[x.geste]);
    }
    for (const c of r.comptes) cles.add('br.e.' + c.etat);
  }
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const manque = [];
  for (const l of langues) {
    const txt = lire(`src/i18n/langues/${l}/brancher.js`) || '';
    const tout = txt + (lire(`src/i18n/langues/${l}/extension.js`) || '');
    for (const k of cles) if (!tout.includes(`"${k}"`)) manque.push(`${l}:${k}`);
  }
  dit(cles.size > 40 && !manque.length, `C1 chaque phrase produite (${cles.size} clés) existe dans les cinq langues`, manque.slice(0, 8).join(', '));
  const frB = lire('src/i18n/langues/fr/brancher.js') || '';
  const titresVerdict = [...cles].filter((k) => k.startsWith('br.g.af.') || k.startsWith('br.g.passu.'));
  const longs = titresVerdict.map((k) => { const m = new RegExp(`"${k.replace(/\./g, '\\.')}": "([^"]*)"`).exec(frB); return m ? [k, m[1].replace(/^(À faire|Pas su) : /, '').replace(/\{compte\}/, 'x').split(/\s+/).length] : [k, 0]; }).filter(([, nMots]) => nMots > 5);
  dit(!longs.length, 'C2 le verdict tient en quelques mots après « À faire : » / « Pas su : » (≤ 5)', JSON.stringify(longs));
  dit(!/Tout est à jour/i.test(frB), 'C3 « Tout est à jour » n’existe pas dans les phrases du branchement');

  }

  // ── D. Les écrans ────────────────────────────────────────────────────────────
  const ext = lire('src/extension/EcranExtension.jsx') || '';
  const srcSans = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '');
  const extCode = srcSans(ext);
  dit(/<TeteBrancher\b/.test(extCode) && /<ChecklistBrancher\b/.test(extCode) && /useBrancher\(/.test(extCode), 'D1 « Brancher VRM » : UN état en tête et la checklist, calculés par la règle (useBrancher → etatBrancher)');
  dit(!/ext\.lies\.lie/.test(extCode) && !/ext\.groupe\.premier/.test(extCode), 'D2 plus de « Lié » à côté d’un pas-à-pas « pas encore » (la contradiction) : la carte « Comptes détectés et liés » et l’ancien pas-à-pas sont partis');
  const panneau = (/const verdictExt = \(\(\) => \{[\s\S]*?\}\)\(\);/.exec(app) || [''])[0];
  dit(!!panneau && !/ru\.ext\.toutAJour/.test(panneau) && /br\.panneau\.lus/.test(panneau), 'D3 le panneau d’état ne dit plus « Tout est à jour » à côté de « Pour agir, ouvre VRM sur ton ordinateur »');
  const adist = srcSans(lire('src/aDistance/EcranADistance.jsx') || '');
  dit(/useBrancher\(/.test(adist) && /<Etiquette\b/.test(adist) && /data-adist-legende[\s\S]{0,120}br\.comptes\.entete/.test(adist) && !/className="n-br-entete"/.test(adist) && /mode="fiche"/.test(adist) && /mode="global"/.test(adist),
    'D4 « Mes comptes » = « Comptes liés » : l’état de chaque compte vient de la MÊME règle, la phrase commune sous « Pourquoi ? » (aucune phrase au premier niveau), les réglages dans la fiche');
  dit(!/adist\.ordi\.aucunSous/.test(adist), 'D5 « Aucun ordinateur n’a donné signe de vie… 5.436 » n’est plus une phrase visible (le détail est sous « Pourquoi ? »)');
  const srv = srcSans(lire('src/serveur/EcranServeur.jsx') || '');
  dit(/data-srv-brancher/.test(srv) && /<Feuille\b/.test(srv) && /srv\.cle\.(n|libelle)/.test(srv) && !/srv\.g\.installer/.test(srv), 'D6 « Ordinateur serveur » : un chiffre clé, « Brancher un compte », les six étapes dans une feuille pas à pas');
  const sondes = srcSans(lire('src/SondesToutVaBien.jsx') || '');
  dit(/data-tvb-ok-repli/.test(sondes) && /tvb\.s\.okRepli/.test(sondes), 'D7 « Tout va bien ? » : une ligne par souci, ce qui va bien est replié');
  const reg = lire('src/ecrans/Reglages.jsx') || '';
  dit(/mode === 'fiche'/.test(reg) && /mode === 'global'/.test(reg) && /PhraseComptePro statut=/.test(reg) && /ouvrirSuppression\(acc\)/.test(reg) && /delierEbay\(c\)/.test(reg), 'D8 toutes les fonctions de « Comptes liés » restent (Pro ou particulier, supprimer des données, délier eBay) — dans la fiche du compte');
  const css = lire('src/extension/extension.css') || '';
  const bloc = (css.split('lot brancher-vrm')[1] || '');
  const hexInterdits = (bloc.match(/#[0-9a-fA-F]{3,8}\b/g) || []);
  dit(!!bloc && !hexInterdits.length && !/ambre|orange|violet|#0068D6|#0071E3|#0A84FF/i.test(bloc), 'D9 aucune couleur en dur ni teinte d’accent (orange, ambre, bleu, violet) dans le style du branchement', hexInterdits.join(' '));
  const brjsx = srcSans(lire('src/brancher/Brancher.jsx') || '');
  dit(!/ton=["']ambre/.test(brjsx) && !/ton=["']ambre/.test(srv.split('export default')[1] || ''), 'D10 aucune rangée « ambre » dans le verdict ni la checklist (« à faire » = l’encre et le gras)');

  // ── N. La navigation ─────────────────────────────────────────────────────────
  const FAMILLE = ['extension', 'adistance', 'vintedaccounts', 'serveur', 'connexions'];
  const montes = new Set([...app.matchAll(/\{tab==='([a-z_]+)'\s*&&\s*<GardeEcran/g)].map((m) => m[1]));
  // (9 déc., v4) un bloc monté sur deux onglets s'écrit `{(tab==='journee'||(tab==='messages'&&…))&&` (les alertes en tête de
  // Messages au téléphone) : c'est le MÊME bloc, compté une fois.
  const nMontes = (app.match(/\{\(?tab==='[a-z_]+'(?:\|\|\(tab==='[a-z_]+'[^)\n]*\))?\)?\s*&&/g) || []).length;
  const absents = FAMILLE.filter((t) => !montes.has(t));
  dit(!absents.length, `N1 chaque route du sujet est MONTÉE (${FAMILLE.join(', ')})`, absents.join(', '));
  // Tous les appels de navigation de src/ qui visent une route du sujet.
  const fichiers = [];
  const parcourir = (d) => { for (const x of fs.readdirSync(path.join(arbre, d), { withFileTypes: true })) { const r = path.join(d, x.name); if (x.isDirectory()) { if (!/i18n|node_modules/.test(x.name)) parcourir(r); } else if (/\.(jsx?|mjs)$/.test(x.name)) fichiers.push(r); } };
  parcourir('src');
  const cibles = new Map();
  for (const rel of fichiers) {
    const t = lire(rel) || '';
    for (const m of t.matchAll(/(?:setTab|onNav|onAller|ouvrirOnglet|allerA)\(\s*'([a-z_]+)'/g)) if (FAMILLE.includes(m[1]) || /^(brancher|comptes|liens)$/.test(m[1])) cibles.set(m[1], (cibles.get(m[1]) || []).concat(rel));
    for (const m of t.matchAll(/[?&]tab=([a-z_]+)/g)) if (FAMILLE.includes(m[1]) || /^(brancher|comptes|liens)$/.test(m[1])) cibles.set(m[1], (cibles.get(m[1]) || []).concat(rel));
  }
  const mortes = [...cibles.keys()].filter((c) => !montes.has(c));
  dit(cibles.size >= 3 && !mortes.length, `N2 aucun appel de navigation vers un écran du sujet qui ne serait pas monté (${[...cibles.keys()].join(', ')})`, mortes.map((c) => `${c} ← ${cibles.get(c)[0]}`).join(' ; '));
  // (10 déc., onglet eBay) 9 000 caractères : la tête de colonne réglée par la barre (onglets au choix) allonge le début de la fonction ;
  // à 6 000, la fenêtre s'arrêtait AVANT les tuiles du sujet et le contrôle rendait rouge une liste vide.
  // (22 déc., train app 5) L'entrée « Administration » en tête des Outils a encore allongé le début : la fenêtre va maintenant
  // jusqu'à la fonction SUIVANTE (le corps entier de groupesMenu), jamais une longueur fixe qui finit avant les tuiles.
  const debutMenu = app.indexOf('function groupesMenu(');
  const finMenu = debutMenu < 0 ? -1 : app.indexOf('\nfunction ', debutMenu + 10);
  const menu = debutMenu < 0 ? '' : app.slice(debutMenu, finMenu > 0 ? finMenu : undefined);
  const tuiles = [...menu.matchAll(/tuile\('([a-z_]+)'\)/g)].map((m) => m[1]).filter((t) => FAMILLE.includes(t));
  dit(tuiles.length >= 2 && tuiles.every((t) => montes.has(t)), `N3 les tuiles du Menu du sujet mènent à un écran monté (${tuiles.join(', ')})`);
  const liens = /\{ id:'liens', type:'nav'[^\n]*onClick:\(\)=>(?:setTab|quitterVers)\('([a-z_]+)'\)/.exec(reg);
  dit(!!liens && montes.has(liens[1]), 'N4 Paramètres → « Mes comptes » mène à un écran monté', liens ? liens[1] : 'rangée introuvable');
  const vaRendre = (t) => { const m = new RegExp(`\\{tab==='${t}'\\s*&&\\s*<GardeEcran[^\\n]*`).exec(app); return m ? m[0] : ''; };
  dit(/<EcranADistance\b/.test(vaRendre('vintedaccounts')) && /<EcranADistance\b/.test(vaRendre('adistance')), 'N5 l’ancienne route « Comptes liés » (vintedaccounts) rend le MÊME écran que « Mes comptes »');
  // (7 déc.) 43 → 42 : `{tab==='ventes'&&…<CaptureVentes/>` (l'enregistreur de l'instantané de Ventes, retiré) était compté ; ce n'était
  // pas un écran — les écrans montés (`montes`) sont inchangés.
  // (9 déc., v4) 44, justifié bloc par bloc (main compté avec la même règle : 43) : les 5 blocs d'alertes d'Aujourd'hui
  // (moderation, forme, connexions, connexion-ebay, verification) s'écrivent `{(tab==='journee'||(tab==='messages'&&…))&&` — les
  // MÊMES blocs, le même contenu, comptés une fois chacun ; + 1 : `messages:alertes` (`<LigneAlertes>` en tête de Messages au
  // téléphone v4 ; `journee:alertes` reste pour l'ancien design). Rien de perdu ; retirer n'importe quel bloc ⇒ rouge.
  // 45 : + 1 `messages:lecture` (l'ordinateur et la lecture ancienne, rendus par Aujourd'hui seul, rendus aussi pour Messages v4).
  dit(nMontes >= 45, `N6 le nombre d’écrans montés ne baisse pas (${nMontes} ≥ 45 : 43 de main le 9 déc. + messages:alertes + messages:lecture de la v4)`);
  fin();
})().catch((err) => { console.log('❌ l’audit s’exécute : ' + (err && err.stack || err)); process.exit(1); });
