// ════════════════════════════════════════════════════════════════════════════
// AUDIT DU LOT « reglages-donnees » (7 déc.) — récit : docs/passation/2026-12-07-reglages-donnees.md
//
//  A. « Bloquer définitivement » ne promet plus que le CA du compte reste : la
//     confirmation passe par tr() et sa phrase française dit que ses ventes SORTENT
//     du CA déclaré ; l'écriture morte de `vinted_ca_keep_removed` est retirée.
//  B. Un réglage d'automatisation dont la copie vers `vrm_reglages_auto` a raté reste « en attente » : la
//     vieille valeur de la ligne ne l'écrase jamais (on le renvoie) ; `save` passe par `pousserReglageAuto`
//     et `appliquerReglagesAutoLigne` par `decisionLigne` (règle EXÉCUTÉE : src/reglagesAutoAttente.js).
//  C. Les tables « nouvelle ← ancienne » des republications (`vinted_brouillon_*`, `coffre_*` avec `recreeDe`) ne
//     rétrécissent jamais : aucune lecture de l'app ne les prend par un `fetch`/`fetchMemo` simple (coupé à 1 000
//     lignes sans le dire, §4.5) — seulement par `lireTout` (paginé, page ratée ⇒ pas su).
//  D. `lireStudioTout` (src/studioPhoto.js) ne ramène que la ligne `studio_photos_{N°}` et ses pages `_sN` : servi par un
//     faux PostgREST qui applique le VRAI sens de `eq`, `like` (`*` = %, `_` = un caractère) et `or=(…)`, le N°3 ne
//     télécharge ni le N°30 ni le N°300 (§4.4) ; le dossier relu reste juste.
//  Les sections suivantes s'ajoutent bug par bug.
//
//  Racine lue : AUDIT_RACINE (défaut : le dépôt) — pour rejouer sur le code d'avant.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
let ko = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) ko++; };
// Le corps d'une fonction `const nom = async (…) => { … }` ou `function nom(…) { … }`.
const corps = (src, debut) => {
  const i = src.indexOf(debut); if (i < 0) return '';
  const a = src.indexOf('{', src.indexOf('=>', i) > 0 && src.indexOf('=>', i) < src.indexOf('{', i) + 200 ? src.indexOf('=>', i) : i);
  let n = 0;
  for (let j = a; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}') { n--; if (!n) return src.slice(a, j + 1); } }
  return '';
};

// ── A ───────────────────────────────────────────────────────────────────────
console.log('A. Bloquer définitivement : la confirmation dit la vérité sur le CA');
{
  const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  const c = corps(reg, 'const disconnectAccount = async');
  ok(!!c, 'disconnectAccount trouvée');
  ok(!/reste dans tes statistiques/.test(c), 'plus de promesse « reste dans tes statistiques »');
  ok(!/vinted_ca_keep_removed/.test(c), 'plus d’écriture morte de vinted_ca_keep_removed');
  const m = /desc:\s*tr\(\s*'([^']+)'/.exec(c);
  ok(!!m, 'la confirmation passe par tr()');
  if (m) {
    let fr = '';
    try { fr = lire('src/i18n/langues/fr/reglagesDonnees.js'); } catch (_) {}
    const v = new RegExp('"' + m[1].replace(/\./g, '\\.') + '":\\s*"([^"]+)"').exec(fr);
    ok(!!v && /sortent/.test(v[1]) && /déclaré/.test(v[1]), 'la phrase dit que ses ventes sortent du CA déclaré');
  }
}

// ── C ───────────────────────────────────────────────────────────────────────
console.log('C. Tables des republications lues en entier (pagination)');
{
  for (const f of ['src/App.jsx', 'src/ecrans/Comptabilite.jsx']) {
    const src = sansCommentaires(lire(f));
    // Chaque appel réseau direct (fetch( / fetchMemo( suivi de son adresse) qui vise ces familles.
    const directs = [];
    const re = /\b(fetch|fetchMemo)\(\s*`[^`]*`/g; let m;
    while ((m = re.exec(src))) if (/id=like\.vinted_brouillon_|recreeDe=not\.is\.null/.test(m[0])) directs.push(m[0].slice(0, 90));
    ok(!directs.length, `${f} : aucune lecture non paginée des tables de republication` + (directs.length ? ' — ' + directs.join(' | ') : ''));
    const pag = (src.match(/lireTout\(\s*'id=like\.(vinted_brouillon_|coffre_\*&meta->>recreeDe)/g) || []).length;
    ok(pag >= 2, `${f} : les tables lues par lireTout (${pag})`);
  }
}

(async () => {
// ── B ───────────────────────────────────────────────────────────────────────
console.log('B. Réglage auto : une copie ratée vers la ligne n’est ni oubliée ni écrasée');
{
  const app = sansCommentaires(lire('src/App.jsx'));
  const ap = corps(app, 'const appliquerReglagesAutoLigne = async');
  ok(/decisionLigne\(/.test(ap) && /lireAttente\(/.test(ap), 'appliquerReglagesAutoLigne consulte les réglages en attente');
  ok(!/ecrireReglagesAutoLigne\(owner,\s*k,\s*r\.v\)/.test(app) && /pousserReglageAuto\(owner,\s*k,\s*r\.v\)/.test(app), 'save passe par pousserReglageAuto (noté, renvoyé si raté)');
  const po = corps(app, 'const pousserReglageAuto = ');
  ok(/noterAttente\(/.test(po) && /leverAttente\(/.test(po) && /setTimeout\(/.test(po), 'pousserReglageAuto note, lève sur succès et réessaie sur échec');
  let M = null;
  try { M = await import(require('url').pathToFileURL(path.join(R, 'src/reglagesAutoAttente.js')).href); } catch (_) {}
  ok(!!M, 'src/reglagesAutoAttente.js se charge');
  if (M) {
    const mem = new Map(); const st = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
    const cles = ['vinted_offres_auto', 'vinted_cadence'];
    const local = { vinted_offres_auto: 'false', vinted_cadence: '{"h":50}' };
    // Il ÉTEINT les offres auto ; la copie vers la ligne échoue (réseau) : la note reste.
    M.noterAttente(st, 'A', 'vinted_offres_auto', false);
    const d1 = M.decisionLigne({ vinted_offres_auto: true, vinted_cadence: { h: 40 } }, { cles, lireLocal: (k) => local[k], enCours: () => false, attente: M.lireAttente(st, 'A') });
    ok(!d1.aPoser.some(([k]) => k === 'vinted_offres_auto'), 'la vieille valeur (allumé) de la ligne ne réécrit PAS son choix');
    ok(d1.aRenvoyer.some(([k, v]) => k === 'vinted_offres_auto' && v === false), 'son choix (éteint) est renvoyé à la ligne');
    ok(d1.aPoser.some(([k]) => k === 'vinted_cadence'), 'une autre clé de la ligne, sans attente, se pose comme avant');
    ok(!Object.keys(M.lireAttente(st, 'B')).length, 'la note d’un autre compte VRM ne compte pas');
    // Un geste plus récent ne se lève pas sur la confirmation d'une valeur plus ancienne.
    M.noterAttente(st, 'A', 'vinted_offres_auto', true);
    M.leverAttente(st, 'A', 'vinted_offres_auto', false);
    ok(M.lireAttente(st, 'A').vinted_offres_auto === true, 'une confirmation d’une ancienne valeur ne lève pas le geste plus récent');
    // La ligne a reçu la valeur ⇒ la note se lève.
    const d2 = M.decisionLigne({ vinted_offres_auto: true }, { cles, lireLocal: (k) => local[k], enCours: () => false, attente: M.lireAttente(st, 'A') });
    ok(d2.aLever.length === 1 && !d2.aRenvoyer.length, 'la ligne porte la valeur en attente ⇒ la note se lève');
    M.leverAttente(st, 'A', 'vinted_offres_auto', true);
    ok(!Object.keys(M.lireAttente(st, 'A')).length, 'note levée');
    // Ligne absente (null lu) : la note est renvoyée quand même.
    M.noterAttente(st, 'A', 'vinted_cadence', { h: 30 });
    const d3 = M.decisionLigne({}, { cles, lireLocal: (k) => local[k], enCours: () => false, attente: M.lireAttente(st, 'A') });
    ok(d3.aRenvoyer.length === 1, 'ligne vide : la note est renvoyée');
  }
}

// ── D ───────────────────────────────────────────────────────────────────────
console.log('D. Photos d’un N° : la ligne exacte et ses pages, rien d’autre');
{
  let S = null;
  try { S = await import(require('url').pathToFileURL(path.join(R, 'src/studioPhoto.js')).href); } catch (e) { console.log('    (' + String(e && e.message).slice(0, 120) + ')'); }
  ok(!!S && typeof S.lireStudioTout === 'function', 'src/studioPhoto.js se charge');
  if (S) {
    const ph = (id) => ({ id, img: 'data:image/jpeg;base64,' + 'A'.repeat(50) });
    const lignes = { studio_photos_3: [ph('a'), ph('b')], studio_photos_3_s2: [ph('c')], studio_photos_30: [ph('x')], studio_photos_300: [ph('y')], studio_photos_31_s2: [ph('z')], studio_photos_3As2: [ph('w')] };
    const motif = (op, v) => op === 'eq' ? (id) => id === v
      // LIKE de Postgres : `*` (PostgREST) et `%` = n'importe quoi, `_` = UN caractère, `\x` = x au sens propre.
      : op === 'like' ? ((re) => (id) => re.test(id))(new RegExp('^' + v.split(/(\\.|[*%_])/).filter(Boolean).map((t) => t[0] === '\\' && t.length === 2 ? t[1].replace(/[.+?^${}()|[\]\\]/g, '\\$&') : (t === '*' || t === '%') ? '.*' : t === '_' ? '.' : t.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('') + '$'))
      : () => false;
    let servies = [];
    const vieux = globalThis.fetch;
    globalThis.fetch = async (u0) => {
      const u = new URL(String(u0)); const filtres = [];
      const idf = u.searchParams.get('id'); if (idf) { const m = /^(eq|like)\.(.*)$/.exec(idf); filtres.push(m ? motif(m[1], m[2]) : () => false); }
      const orf = u.searchParams.get('or');
      if (orf) { const parts = orf.replace(/^\(|\)$/g, '').split(','); const fs2 = parts.map((x) => { const m = /^id\.(eq|like)\.(.*)$/.exec(x); return m ? motif(m[1], m[2]) : () => false; }); filtres.push((id) => fs2.some((f) => f(id))); }
      const rows = Object.keys(lignes).filter((id) => filtres.length && filtres.every((f) => f(id))).map((id) => ({ id, photos: lignes[id] }));
      servies = servies.concat(rows.map((r) => r.id));
      return { ok: true, status: 200, json: async () => rows };
    };
    let lu = null;
    try { lu = await S.lireStudioTout({ url: 'https://base.exemple', auth: () => ({}) }, '3'); } catch (_) {}
    globalThis.fetch = vieux;
    ok(!!lu && lu.photos.map((p) => p.id).join(',') === 'a,b,c', 'le dossier du N°3 est relu en entier, dans l’ordre');
    const etrangeres = servies.filter((id) => !/^studio_photos_3(_s\d+)?$/.test(id));
    ok(!etrangeres.length, 'aucun dossier d’un autre N° téléchargé' + (etrangeres.length ? ' — ' + etrangeres.join(', ') : ''));
  }
}

console.log(ko ? `\n✗ ${ko} contrôle(s) rouge(s)` : '\n✓ audit-reglages-donnees vert');
process.exit(ko ? 1 : 0);
})();
