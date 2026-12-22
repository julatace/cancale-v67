// ════════════════════════════════════════════════════════════════════════════
//  « DES NUMÉROS DONNÉS SANS RÉSEAU… » EN LIGNE — LA BASE DE LA FILE (21 déc.)
//
//  Julien, en ligne, après « Recharger » : « Des numéros donnés sans réseau sur
//  cet appareil croisent ceux d'un autre appareil… ». La file d'envoi
//  (src/fileEnvoi.js) note CHAQUE écriture d'une clé synchronisée, en ligne
//  aussi, et ne la sort que si aucun geste n'est venu pendant l'aller-retour.
//  Une clé réécrite pendant l'envoi (numérotation de nouvelles annonces captées,
//  fiches remises à jour) restait donc dans la file avec la base de son PREMIER
//  geste, même après une écriture ACCEPTÉE. Au chargement suivant, la fusion
//  partait de cette vieille base : des N° déjà acceptés par le nuage passaient
//  pour « donnés des deux côtés » et une reprise faite ailleurs (republication)
//  devenait un « croisement ». On exécute le VRAI module comme App.jsx l'appelle :
//   A. reprise ailleurs + N° acceptés ⇒ AUCUN croisement, rien renuméroté ;
//   B. un vrai croisement ⇒ dit UNE fois (pas à chaque ouverture), et NOMMÉ
//      (l'article, le N°, le carton) ;
//   C. la même valeur des deux côtés ⇒ jamais un croisement ;
//   D. un article qui porte le même N° ici et au nuage le garde ; le pool ne
//      perd aucun N° ;
//   E. App.jsx branche : `acquitterFile(f.data)`, `rebaserFile`, `decrireConflits`,
//      et un PATCH refusé (0 ligne, même révision relue) n'est plus « devancé ».
//  `--prouve` : chaque mutation de la règle doit rendre au moins un rouge.
//  Rouge sur origin/main : copier ce fichier dans un `git archive` d'avant et le
//  lancer depuis cet arbre.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { pathToFileURL } = require('node:url');
const racine = path.join(__dirname, '..');
const cleNum = (v) => { const s = String(v == null ? '' : v).toUpperCase().replace(/\s+/g, ''); const m = /^([A-Z]*)0*(\d+)$/.exec(s); return m ? m[1] + m[2] : s; };
const FICHES = 'vinted_annonce_numeros', POOL = 'vinted_used_numeros';
const CLES = [FICHES, POOL];
const OWNER = 'u1';

const stockage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const lit = (st, k) => { const t = st.getItem(k); return t == null ? undefined : JSON.parse(t); };
const copie = (x) => JSON.parse(JSON.stringify(x));
const trFaux = (k, p = {}) => k + JSON.stringify(p);

async function charger(dir) {
  const t = '?t=' + Date.now() + Math.random();
  const F = await import(pathToFileURL(path.join(dir, 'fileEnvoi.js')).href + t);
  const U = await import(pathToFileURL(path.join(dir, 'fusionNuage.js')).href + t);
  return { F, U };
}

// L'appareil, comme App.jsx (save → noterSaisie ; cloudPush → fusion, PATCH sur rev, acquitter ;
// chargement → fusionAuChargement, restauration, rebaserFile).
function appareil({ F, U }, st) {
  const app = { base: {}, snap: null };
  const local = () => { const L = {}; for (const k of CLES) { const v = lit(st, k); if (v !== undefined) L[k] = v; } return L; };
  app.save = (k, v) => {
    const avant = st.getItem(k), txt = JSON.stringify(v);
    st.setItem(k, txt);
    const f = F.lireFile(st, OWNER);
    if (txt !== avant || (f && f.cles[k])) F.noterSaisie(st, OWNER, k, app.base[k]);
  };
  // L'envoi en deux temps : `depart` (instantané + fusion calculée), `fin` (écriture acceptée).
  app.depart = (N) => {
    const inst = F.instantane(st, OWNER);
    const f = U.fusionnerLigne({ cles: CLES, base: app.base, local: local(), nuage: N.data, cleNum });
    if (f.conflit) return { conflit: f.conflit };
    return { inst, f };
  };
  app.fin = (N, { inst, f }) => {
    if (N.data.rev !== app.snap.rev) throw new Error('banc : devancé imprévu');
    N.data = { ...copie(f.data), rev: N.data.rev + 1 };
    app.snap = { rev: N.data.rev };
    app.base = copie(f.data);
    F.acquitter(st, OWNER, inst, null, f.data);   // App.jsx : acquitterFile(f.data)
  };
  app.ouvrir = (N) => {
    const c = copie(N.data);
    const file = F.lireFile(st, OWNER);
    const L = local();
    const r = F.fusionAuChargement({ file, local: L, nuage: c, majNuage: null, cleNum });
    for (const k of CLES) {
      if (c[k] === undefined) continue;
      let v = Object.prototype.hasOwnProperty.call(r.vals, k) ? r.vals[k] : c[k];
      if (k === POOL) v = U.unionPool(L[k], c[k], cleNum);
      // `fusionNumerosAuChargement` d'App.jsx (fiches) : une fiche de l'appareil que le nuage n'a pas est GARDÉE.
      if (k === FICHES && L[k]) { const repris = new Set(Object.values(v).map((e) => e && e.repriseDe).filter(Boolean).map(String)); v = { ...v }; for (const [id, e] of Object.entries(L[k])) if (!v[id] && !repris.has(String(id))) v[id] = e; }
      st.setItem(k, JSON.stringify(v));
    }
    for (const k of r.ecartees) F.oublierCle(st, OWNER, k);
    if (typeof F.rebaserFile === 'function') F.rebaserFile(st, OWNER, c);
    app.base = {}; for (const k of CLES) if (c[k] !== undefined) app.base[k] = copie(c[k]);
    app.snap = { rev: c.rev };
    // Le toast d'App.jsx : `decrireConflits(details)` (avant : toute clé en conflit).
    app.toast = typeof F.decrireConflits === 'function' ? F.decrireConflits(r.details, trFaux) : (r.conflits.length ? 'td.numerosDonnesSansReseau' : '');
    return r;
  };
  return app;
}

async function verifier(dir, sourceApp) {
  const M = await charger(dir);
  const rouges = [];
  const ok = (c, m) => { if (!c) rouges.push(m); };

  // ── A. Une reprise faite ailleurs, des N° déjà ACCEPTÉS : aucun croisement ──
  {
    const N = { data: { rev: 1, [FICHES]: { A: { numero: '5', title: 'Air Max 1' } }, [POOL]: ['5'] } };
    const st = stockage(); const a = appareil(M, st);
    a.ouvrir(N);
    // Une nouvelle annonce captée : X reçoit le N°12 (fiches + pool).
    a.save(FICHES, { ...lit(st, FICHES), X: { numero: '12', title: 'Jordan 4' } });
    a.save(POOL, [...lit(st, POOL), '12']);
    const env = a.depart(N);
    ok(!env.conflit, 'A0 : l’envoi ne doit pas se refuser');
    // PENDANT l'aller-retour : une autre annonce captée, Y reçoit le N°13.
    a.save(FICHES, { ...lit(st, FICHES), Y: { numero: '13', title: 'Dunk Low' } });
    a.save(POOL, [...lit(st, POOL), '13']);
    a.fin(N, env);   // le nuage ACCEPTE {A:5, X:12}
    // Avant le second envoi : « Recharger ». Ailleurs, X a été republiée (reprise : X2 garde le N°12).
    N.data = { ...N.data, rev: N.data.rev + 1, [FICHES]: { A: N.data[FICHES].A, X2: { numero: '12', title: 'Jordan 4', repriseDe: 'X' } } };
    const r = a.ouvrir(N);
    ok(!r.conflits.length, `A1 : une reprise faite ailleurs n'est pas un croisement (conflits : ${JSON.stringify(r.conflits)})`);
    ok(!a.toast, `A2 : aucun message « numéros croisés » quand rien ne se croise (message : ${a.toast})`);
    const fi = lit(st, FICHES) || {};
    ok(fi.X2 && cleNum(fi.X2.numero) === '12', 'A3 : la reprise garde son N°12');
    ok(fi.Y && cleNum(fi.Y.numero) === '13', 'A4 : la nouvelle annonce Y garde son N°13 (pas encore envoyé)');
    ok(fi.A && cleNum(fi.A.numero) === '5', 'A5 : A garde son N°5');
    const pool = (lit(st, POOL) || []).map(cleNum);
    ok(['5', '12', '13'].every((n) => pool.includes(n)), 'A6 : le pool garde 5, 12 et 13 (jamais un N° retiré)');
  }

  // ── B. Un VRAI croisement : dit une fois, nommé ─────────────────────────────
  {
    const N = { data: { rev: 1, [FICHES]: { A: { numero: '5', title: 'Air Max 1' } }, [POOL]: ['5'] } };
    const st = stockage(); const a = appareil(M, st);
    a.ouvrir(N);
    // Sans réseau : X reçoit le N°12.
    a.save(FICHES, { ...lit(st, FICHES), X: { numero: '12', title: 'Jordan 4' } });
    a.save(POOL, [...lit(st, POOL), '12']);
    // Un autre appareil donne le N°12 à Z.
    N.data = { ...N.data, rev: 2, [FICHES]: { ...N.data[FICHES], Z: { numero: '12', title: 'Yeezy 350' } }, [POOL]: ['5', '12'] };
    const r1 = a.ouvrir(N);
    ok(r1.conflits.includes(FICHES), 'B1 : deux articles sous le N°12 = un croisement');
    ok(/12/.test(a.toast) && /Jordan 4/.test(a.toast) && /Yeezy 350/.test(a.toast), `B2 : le message nomme le N° et les deux articles (message : ${a.toast})`);
    ok(/memeNumero/.test(a.toast), 'B3 : le message dit quel carton regarder (td.numCroise.memeNumero)');
    const fi = lit(st, FICHES) || {};
    ok(fi.Z && cleNum(fi.Z.numero) === '12', 'B4 : le N° du nuage reste à Z');
    // Rouvert sans nouvel envoi : la même vieille base ne refait pas le même message.
    const r2 = a.ouvrir(N);
    ok(!r2.conflits.length && !a.toast, `B5 : le même croisement n'est pas redit à chaque ouverture (message : ${a.toast})`);
  }

  // ── C. La même valeur des deux côtés n'est jamais un croisement ─────────────
  {
    const N = { data: { rev: 1, [FICHES]: {}, [POOL]: [] } };
    const st = stockage(); const a = appareil(M, st);
    a.ouvrir(N);
    a.save(FICHES, { X: { numero: '7', title: 'Samba' } });
    a.save(POOL, ['7']);
    // Envoyé sans réponse : le nuage porte la même chose.
    N.data = { rev: 2, [FICHES]: { X: { numero: '7', title: 'Samba' } }, [POOL]: ['7'] };
    const r = a.ouvrir(N);
    ok(!r.conflits.length && !a.toast, 'C1 : la même valeur renvoyée n’est pas un croisement');
  }

  // ── D. Un vrai « deux N° pour un article » : le N° commun n'est jamais changé ──
  {
    const N = { data: { rev: 1, [FICHES]: { A: { numero: '5', title: 'Air Max 1' }, X: { title: 'Jordan 4' } }, [POOL]: ['5'] } };
    const st = stockage(); const a = appareil(M, st);
    a.ouvrir(N);
    a.save(FICHES, { ...lit(st, FICHES), X: { numero: '12', title: 'Jordan 4' } });
    a.save(POOL, ['5', '12']);
    N.data = { ...N.data, rev: 2, [FICHES]: { ...N.data[FICHES], X: { numero: '13', title: 'Jordan 4' } }, [POOL]: ['5', '13'] };
    a.ouvrir(N);
    const fi = lit(st, FICHES) || {};
    ok(fi.A && cleNum(fi.A.numero) === '5', 'D1 : A, au même N° ici et au nuage, ne change pas');
    ok(/Jordan 4/.test(a.toast) && /13/.test(a.toast) && /12/.test(a.toast), `D2 : « deux N° » nomme l'article, le N° gardé et celui de cet appareil (message : ${a.toast})`);
    const pool = (lit(st, POOL) || []).map(cleNum);
    ok(['5', '12', '13'].every((n) => pool.includes(n)), 'D3 : le N°12 de cet appareil reste dans le pool (jamais redonné)');
  }

  // ── E. App.jsx branche le module ─────────────────────────────────────────────
  if (sourceApp != null) {
    const s = sourceApp.replace(/\/\/[^\n]*/g, '');
    ok((s.match(/acquitterFile\(f\.data\)/g) || []).length >= 2, 'E1 : cloudPush acquitte avec ce que le nuage porte (acquitterFile(f.data))');
    ok(/rebaserFile\(localStorage, ownerCh, cloud\)/.test(s), 'E2 : le chargement rebase la file sur le nuage lu');
    ok(/decrireConflits\(repriseFile\.details, tr\)/.test(s) && !/td\.numerosDonnesSansReseau/.test(s), 'E3 : le message nomme le croisement (plus la phrase générique)');
    ok(/c\.rev === rev0/.test(s), 'E4 : un PATCH refusé (0 ligne, même révision relue) est dit, pas pris pour « devancé »');
  }
  return rouges;
}

async function arbre(srcDir, mutation) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'numfile-'));
  for (const f of ['fileEnvoi.js', 'fusionNuage.js']) {
    let t = fs.readFileSync(path.join(srcDir, f), 'utf8');
    if (mutation && mutation.f === f) { if (!t.includes(mutation.de)) throw new Error('mutation introuvable : ' + mutation.nom); t = t.replace(mutation.de, mutation.vers); }
    fs.writeFileSync(path.join(d, f), t);
  }
  fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  return d;
}

(async () => {
  const src = path.join(racine, 'src');
  let sourceApp = null; try { sourceApp = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8'); } catch (_) {}
  const d = await arbre(src);
  const rouges = await verifier(d, sourceApp);
  if (rouges.length) { console.log('ROUGE — ' + rouges.length + ' :'); rouges.forEach((r) => console.log('  ✗ ' + r)); }
  else console.log('VERT — audit-numeros-file-base : la file part de ce que le nuage a accepté ; un croisement n’est dit que s’il existe, nommé, une fois.');
  if (process.argv.includes('--prouve')) {
    const MUT = [
      { nom: 'acquitter ne rebase plus', f: 'fileEnvoi.js', de: 'if (estObjet(accepte)) { f.cles[k] = avecBase(f.cles[k], accepte[k]); rebase++; }', vers: '' },
      { nom: 'rebaserFile ne fait rien', f: 'fileEnvoi.js', de: 'for (const k of ks) f.cles[k] = avecBase(f.cles[k], nuage[k]);', vers: '' },
      { nom: 'message sans le N°', f: 'fileEnvoi.js', de: "tr('td.numCroise.memeNumero', { numero: d.numero,", vers: "tr('td.numCroise.memeNumero', { numero: '',"},
      { nom: 'le croisement n’est plus nommé', f: 'fileEnvoi.js', de: "details.push(detailConflit(r.conflit, L, N, cleNum));", vers: "details.push({});" },
    ];
    let echecs = 0;
    for (const m of MUT) {
      const dm = await arbre(src, m);
      const r = await verifier(dm, null);
      console.log((r.length ? '  ✓ rouge' : '  ✗ RESTE VERT') + ' — mutation « ' + m.nom + ' »' + (r.length ? ' (' + r[0] + ')' : ''));
      if (!r.length) echecs++;
    }
    if (echecs) { console.log('PREUVE ÉCHOUÉE'); process.exit(1); }
  }
  process.exit(rouges.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
