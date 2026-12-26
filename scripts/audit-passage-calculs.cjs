// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE PASSAGE À L'OFFRE DES CALCULS, UNE SEULE FOIS, LU AU SERVEUR (24 déc. 2026, lot passage-1999)
//         node scripts/audit-passage-calculs.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 17 h 23) : « quand il passe à 19,99, on va tout recalculer depuis le début… avec une animation du robot ».
// EXÉCUTE la vraie règle du serveur (api/_lib/passage-calculs.js) sur une base SIMULÉE (PostgREST : filtres `owner`, `id`,
// `data->>calculs`, `data->passage->>id` ; une lecture rend l'état AU MOMENT de l'appel) et la vraie règle de l'app
// (src/robot/passage/etapes.js) :
//   D  la décision pure (pas lue · pas su · première fois · montée · déjà vu · descente · 7 jours) ;
//   S  sur la base : lecture ratée ⇒ rien écrit ; première fois ⇒ noté, aucun passage ; montée ⇒ UN passage, rendu jusqu'à
//      « vu » ; écriture ratée ⇒ aucun passage (puis rendu à la lecture suivante) ; deux lectures simultanées ⇒ un seul
//      passage ; propriétaire et « Voir comme » ⇒ aucune lecture ; descente puis montée ⇒ un NOUVEAU passage ; « vu » d'un
//      autre id ⇒ refusé ;
//   A  l'app : passage montré seulement si le serveur le dit ET que les calculs sont ouverts (lus), pas deux fois ; chaque
//      étape lue dans SA ligne publiée, « — » (null) sinon, jamais un nombre inventé ;
//   C  le câblage : la route `abonnement` rend `passageCalculs` (propriétaire, « Voir comme » passés), la route « vu » (POST) ;
//      la porte de l'app met la relance dans SA clé et monte le robot HORS de la clé ; le robot ne lit aucun plan (le passage
//      vient du serveur) ; `prefers-reduced-motion` respecté (CSS et rythme des étapes).
// `--prouve` : chaque MUTATION de la règle du serveur (copiée à côté, réaffaiblie) doit rendre la suite ROUGE.
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const LIB = path.join(R, 'api', '_lib');
const OWNER = '11111111-2222-4333-8444-555555555555';
const J = 86400000;
const T0 = Date.UTC(2026, 11, 24, 9, 0, 0);

// La base simulée. `pannes` : { lecture, ecriture } (nombre d'appels à faire échouer). `journal` : chaque appel.
function base() {
  const lignes = new Map();
  const b = { lignes, journal: [], pannes: { lecture: 0, ecriture: 0 } };
  const cle = (o, id) => o + '|' + id;
  b.fetch = async (url, opt = {}) => {
    const u = new URL(url);
    const m = (opt.method || 'GET').toUpperCase();
    b.journal.push(m);
    const q = (k) => { const v = u.searchParams.get(k); return v && v.startsWith('eq.') ? decodeURIComponent(v.slice(3)) : null; };
    const rep = (status, corps) => ({ ok: status >= 200 && status < 300, status, json: async () => corps });
    if (m === 'GET') {
      if (b.pannes.lecture > 0) { b.pannes.lecture--; return rep(500, { message: 'panne' }); }
      const l = lignes.get(cle(q('owner'), q('id')));
      const instant = l ? JSON.parse(JSON.stringify(l)) : null;   // l'état AU MOMENT de l'appel
      return rep(200, instant ? [{ data: instant }] : []);
    }
    if (b.pannes.ecriture > 0) { b.pannes.ecriture--; return rep(500, { message: 'panne' }); }
    if (m === 'POST') {
      const corps = JSON.parse(opt.body);
      for (const r of corps) lignes.set(cle(r.owner, r.id), r.data);
      return rep(201, []);
    }
    if (m === 'PATCH') {
      const k = cle(q('owner'), q('id'));
      const l = lignes.get(k);
      if (!l) return rep(200, []);
      const c = q('data->>calculs');
      if (c != null && String(l.calculs) !== c) return rep(200, []);
      const pid = q('data->passage->>id');
      if (pid != null && !(l.passage && l.passage.id === pid)) return rep(200, []);
      const corps = JSON.parse(opt.body);
      lignes.set(k, corps.data);
      return rep(200, [{ data: corps.data }]);
    }
    return rep(405, {});
  };
  return b;
}

async function suite(fichierRegle, dire) {
  const P = await import(pathToFileURL(fichierRegle).href + '?t=' + Date.now() + Math.random());
  const E = await import(pathToFileURL(path.join(R, 'src', 'robot', 'passage', 'etapes.js')).href);
  let ko = 0;
  const ok = (c, m, d) => { if (!c) ko++; if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); };
  const D = P.deciderPassage;

  // ── D. la décision ──────────────────────────────────────────────────────────────────────────────────────────────
  ok(D(undefined, 'pro', T0).mode === 'rien' && D(undefined, 'pro', T0).ecrire === null, 'D1 marque pas lue ⇒ rien écrit, aucun passage');
  ok(D({ plan: 'extension', calculs: false }, null, T0).mode === 'rien', 'D2 plan pas su ⇒ rien');
  { const d = D(null, 'pro', T0); ok(d.passage === null && d.mode === 'noter' && d.ecrire.calculs === true, 'D3 première fois (Tout VRM) ⇒ noté, AUCUN passage', d); }
  { const d = D(null, 'extension', T0); ok(d.passage === null && d.ecrire.calculs === false, 'D4 première fois (9,99 €) ⇒ noté « fermés »', d); }
  { const d = D({ plan: 'extension', calculs: false }, 'pro', T0); ok(d.mode === 'monter' && d.passage && d.passage.de === 'extension' && d.passage.vers === 'pro' && d.ecrire.vu === false, 'D5 9,99 € → 19,99 € ⇒ LE passage', d); }
  { const d = D({ plan: 'gratuit', calculs: false }, 'illimite', T0); ok(d.passage && d.passage.de === 'gratuit' && d.passage.vers === 'illimite', 'D6 Gratuit → 24,99 € ⇒ passage', d); }
  ok(D({ plan: 'extension', calculs: false }, 'extension', T0).mode === 'rien', 'D7 rien ne change ⇒ rien');
  ok(D({ plan: 'gratuit', calculs: false }, 'extension', T0).passage === null, 'D8 Gratuit → 9,99 € (calculs toujours fermés) ⇒ aucun passage');
  const p = { id: 'p' + T0, de: 'extension', vers: 'pro', le: new Date(T0).toISOString() };
  ok(D({ plan: 'pro', calculs: true, passage: p, vu: false }, 'pro', T0 + J).passage?.id === p.id, 'D9 passage pas encore vu ⇒ rendu à nouveau');
  ok(D({ plan: 'pro', calculs: true, passage: p, vu: true }, 'pro', T0 + J).passage === null, 'D10 passage vu ⇒ plus jamais rendu');
  ok(D({ plan: 'pro', calculs: true, passage: p, vu: false }, 'pro', T0 + 8 * J).passage === null, 'D11 au-delà de 7 jours ⇒ plus rendu');
  { const d = D({ plan: 'pro', calculs: true, passage: p, vu: true }, 'extension', T0 + J); ok(d.mode === 'descendre' && d.ecrire.calculs === false && !d.ecrire.passage, 'D12 descente ⇒ « fermés » à nouveau', d); }
  ok(D({ plan: 'n-importe', calculs: 'oui' }, 'pro', T0).mode === 'noter' && D({ plan: 'n-importe', calculs: 'oui' }, 'pro', T0).passage === null, 'D13 marque illisible ⇒ refaite, aucun passage');

  // ── S. sur la base ──────────────────────────────────────────────────────────────────────────────────────────────
  const opts = (b, t = T0) => ({ fetcher: b.fetch, service: 'eyJcle', maintenant: t });
  { const b = base(); b.pannes.lecture = 1; const r = await P.passageCalculsDe(OWNER, 'pro', opts(b)); ok(r === null && !b.journal.some((m) => m !== 'GET'), 'S1 lecture ratée ⇒ aucun passage, RIEN écrit', b.journal); }
  { const b = base(); const r = await P.passageCalculsDe(OWNER, 'pro', opts(b)); ok(r === null && b.lignes.size === 1, 'S2 première lecture (déjà Tout VRM) ⇒ notée, aucun passage'); }
  {
    const b = base();
    await P.passageCalculsDe(OWNER, 'extension', opts(b));
    const r1 = await P.passageCalculsDe(OWNER, 'pro', opts(b, T0 + 1000));
    ok(r1 && r1.de === 'extension' && r1.vers === 'pro', 'S3 9,99 € puis 19,99 € ⇒ LE passage', r1);
    const r2 = await P.passageCalculsDe(OWNER, 'pro', opts(b, T0 + 2000));
    ok(r2 && r1 && r2.id === r1.id, 'S4 pas encore vu ⇒ le MÊME passage (l’app fermée avant la fin)', r2);
    const faux = await P.marquerPassageVu(OWNER, 'p123456789012', opts(b));
    ok(faux === false, 'S5 « vu » d’un autre id ⇒ refusé');
    const vu = r1 ? await P.marquerPassageVu(OWNER, r1.id, opts(b)) : false;
    ok(vu === true, 'S6 « vu » de CE passage ⇒ noté');
    const r3 = await P.passageCalculsDe(OWNER, 'pro', opts(b, T0 + 3000));
    ok(r3 === null, 'S7 après « vu » ⇒ plus jamais rendu (une seule fois)', r3);
    await P.passageCalculsDe(OWNER, 'extension', opts(b, T0 + 4000));
    const r4 = await P.passageCalculsDe(OWNER, 'pro', opts(b, T0 + 5000));
    ok(r4 && r1 && r4.id !== r1.id, 'S8 descente puis nouvelle montée ⇒ un NOUVEAU passage', r4);
  }
  {
    const b = base();
    await P.passageCalculsDe(OWNER, 'extension', opts(b));
    b.pannes.ecriture = 1;
    const r1 = await P.passageCalculsDe(OWNER, 'pro', opts(b, T0 + 1000));
    ok(r1 === null, 'S9 écriture du passage ratée ⇒ aucun passage rendu (sinon il reviendrait à chaque lecture)', r1);
    const r2 = await P.passageCalculsDe(OWNER, 'pro', opts(b, T0 + 2000));
    ok(r2 && r2.vers === 'pro', 'S10 lecture suivante ⇒ le passage (la marque disait encore « fermés »)', r2);
  }
  {
    const b = base();
    await P.passageCalculsDe(OWNER, 'extension', opts(b));
    const [a, c] = await Promise.all([P.passageCalculsDe(OWNER, 'pro', opts(b, T0 + 1000)), P.passageCalculsDe(OWNER, 'pro', opts(b, T0 + 1001))]);
    ok([a, c].filter(Boolean).length === 1, 'S11 deux lectures simultanées ⇒ UN seul passage', [a, c]);
  }
  {
    const b = base();
    const r1 = await P.passageCalculsDe(OWNER, 'pro', { ...opts(b), proprietaire: true });
    const r2 = await P.passageCalculsDe(OWNER, 'pro', { ...opts(b), voirComme: 'pro' });
    const r3 = await P.passageCalculsDe(OWNER, null, opts(b));
    ok(r1 === null && r2 === null && r3 === null && b.journal.length === 0, 'S12 propriétaire, « Voir comme », plan pas su ⇒ ni lu ni écrit', b.journal);
  }

  // ── A. l'app ────────────────────────────────────────────────────────────────────────────────────────────────────
  const ouvert = { plan: 'pro', droits: { calculs: true } };
  ok(E.passageAMontrer({ ...ouvert, passageCalculs: p })?.id === p.id, 'A1 passage du serveur + calculs ouverts ⇒ montré');
  ok(E.passageAMontrer({ plan: 'extension', droits: { calculs: false }, passageCalculs: p }) === null, 'A2 calculs fermés (lus) ⇒ jamais montré');
  ok(E.passageAMontrer({ ...ouvert, passageCalculs: p }, p.id) === null, 'A3 déjà montré sur cet appareil ⇒ pas deux fois');
  ok(E.passageAMontrer({ ...ouvert }) === null && E.passageAMontrer({ ...ouvert, passageCalculs: { id: 'x', de: 'extension', vers: 'pro' } }) === null && E.passageAMontrer(undefined) === null, 'A4 sans passage du serveur (ou illisible) ⇒ rien (le navigateur ne le déduit pas)');
  const et = (id) => E.ETAPES.find((e) => e.id === id);
  ok(E.resultatEtape(et('ventes'), { v: 1, l: [[1], [2], [3]] }).n === 3, 'A5 Ventes : le nombre de lignes du relevé publié');
  ok(E.resultatEtape(et('ventes'), null).n === null && E.resultatEtape(et('urssaf'), { mois: 'x' }).n === null, 'A6 ligne absente ou illisible ⇒ « — » (null), jamais 0');
  ok(E.resultatEtape(et('benefice'), { jours: { '2026-11-02': [1], '2026-11-20': [2], '2026-12-01': [3] } }).n === 2, 'A7 Bénéfice : les mois distincts publiés');
  ok(E.resultatEtape(et('achats'), { jours: { bidule: 1 } }).n === null, 'A8 une clé qui n’est pas une date ⇒ pas su');
  ok(E.resultatEtape(et('urssaf'), { mois: [{}, {}] }).n === 2, 'A9 URSSAF : les mois publiés');
  ok(E.ETAPES.filter((e) => e.cle).every((e) => typeof e.lire === 'function'), 'A10 chaque étape chiffrée lit SA ligne publiée');

  // ── C. le câblage ───────────────────────────────────────────────────────────────────────────────────────────────
  const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
  const compte = sansCom(fs.readFileSync(path.join(R, 'api', 'compte.js'), 'utf8'));
  ok(/passageCalculsDe\(u\.id, planPaye || plan, \{ proprietaire: acc\.proprietaire, voirComme: acc\.voirComme/.test(compte) && /^\s*passageCalculs,$/m.test(compte), 'C1 la route abonnement rend `passageCalculs`, le plan du SERVEUR, propriétaire et « Voir comme » passés');
  ok(/mode === 'passage-calculs-vu'\) \{ if \(m !== 'POST'\)/.test(compte) && /marquerPassageVu\(u\.id/.test(compte), 'C2 la route « vu » : POST, au nom de la session');
  const app = sansCom(fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8'));
  ok(/<React\.Fragment key=\{sigPlan \+ ':' \+ genCalculs\}>\{children\}<\/React\.Fragment>(?:<Suspense fallback=\{null\}>)?<PassageCalculs /.test(app), 'C3 la relance est dans la clé de l’app ; le robot monté HORS de la clé');
  const comp = sansCom(fs.readFileSync(path.join(R, 'src', 'robot', 'PassageCalculs.jsx'), 'utf8'));
  ok(/relancerCalculs\(\)/.test(comp) && /passageAMontrer\(x, lireVu\(\)\)/.test(comp), 'C4 le robot relance les calculs à la lecture du passage');
  ok(!/\.plan\b|droitsDuPlan|calculsOuverts\(/.test(comp), 'C5 le robot ne lit aucun plan : le passage vient du serveur');
  ok(/prefers-reduced-motion: reduce/.test(comp) && /if \(!reduit\)/.test(comp), 'C6 mouvement réduit : aucun rythme d’étapes');
  const css = fs.readFileSync(path.join(R, 'src', 'robot', 'passage.css'), 'utf8');
  ok(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/.test(css), 'C7 mouvement réduit : aucune animation (CSS)');
  ok(/mode=passage-calculs-vu/.test(comp) && /localStorage\.setItem\(CLE_VU/.test(comp), 'C8 fini ⇒ « vu » au serveur et sur l’appareil');
  return ko;
}

(async () => {
  const prouve = process.argv.includes('--prouve');
  const vrai = path.join(LIB, 'passage-calculs.js');
  const ko = await suite(vrai, true);
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ passage-calculs : tout est vert');
  if (!prouve) process.exit(ko ? 1 : 0);
  const src = fs.readFileSync(vrai, 'utf8');
  const MUT = [
    ['montée sans PATCH conditionnel (deux passages simultanés)', "const cond = d.mode === 'monter' ? '&data->>calculs=eq.false' : '';", "const cond = '';"],
    ['passage rendu même si son écriture a raté', "    if (!r || !r.ok) return null;\n    const j = await r.json().catch(() => null);\n    // Une seule", "    if (!r || !r.ok) return d.passage;\n    const j = await r.json().catch(() => null);\n    // Une seule"],
    ['première fois = passage', "if (m === null) return { passage: null,", "if (m === null) return { passage: calculs ? { id: 'p' + Math.floor(maintenant), de: 'gratuit', vers: plan, le: at } : null,"],
    ['« vu » ignoré', 'if (calculs && m.vu === false && passageValide', 'if (calculs && passageValide'],
    ['lecture ratée traitée comme « aucune marque »', "if (marque === undefined || !planValide(plan)) return rien;", "if (!planValide(plan)) return rien; if (marque === undefined) marque = null;"],
  ];
  let rouges = 0;
  for (const [nom, a, b] of MUT) {
    if (!src.includes(a)) { console.log('  ❌ mutation introuvable : ' + nom); process.exitCode = 1; continue; }
    const f = path.join(LIB, `.passage-calculs-mut-${process.pid}.js`);
    fs.writeFileSync(f, src.replace(a, b));
    let k;
    try { k = await suite(f, false); } finally { fs.rmSync(f, { force: true }); }
    console.log((k ? '  ✅ ROUGE' : '  ❌ reste VERT') + ' — mutation : ' + nom + (k ? ` (${k})` : ''));
    if (k) rouges++;
  }
  console.log(rouges === MUT.length ? `\n✅ chaque mutation (${MUT.length}) rend la suite rouge` : `\n❌ ${MUT.length - rouges} mutation(s) restée(s) verte(s)`);
  process.exit(ko || rouges !== MUT.length ? 1 : 0);
})();
