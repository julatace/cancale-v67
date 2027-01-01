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
//  E. « Marquer mes photos » (EXÉCUTÉ : le vrai `creerArticleEnAttente` tiré d'App.jsx, ses voisins posés neutres) :
//     éteint ⇒ aucune marque, aucune clé créée, aucun identifiant tiré, les photos écrites telles quelles ;
//     allumé + enregistrement raté ⇒ la création rend les images VRAIMENT marquées (`finales`), et « Réessayer »
//     (EnAttente.jsx) réécrit celles-ci — jamais des photos sans marque dans un dossier dit « marqué ».
//  F. Favoris pilotés (src/favorisPilote/PiloteFavoris.jsx) : après chaque lecture (file, aperçu), la réponse n'est posée
//     que si le compte affiché est TOUJOURS celui pour lequel elle est partie ; « Envoyer » ne part pas si le compte a
//     changé pendant la confirmation.
//  G. « Tout réafficher » (EXÉCUTÉ : le vrai `toutAfficher` tiré de Reglages.jsx) : une base qui répond 401/5xx ou une
//     coupure ⇒ rien n'est réaffiché (ni la liste noire vidée à l'écran, ni les comptes masqués), aucun « réaffichés »,
//     l'échec est dit ; une réponse 2xx ⇒ tout est réaffiché, l'écriture estampillée par `withOwner` (§4.3).
//  (Le prix Pro pas su sans date de versement — même lot — est contrôlé par audit-vinted-pro.cjs D5/D6.)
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

// ── E ───────────────────────────────────────────────────────────────────────
console.log('E. Marquer mes photos : le réglage est suivi, « Réessayer » réécrit les images marquées');
{
  // (17 déc., demarrage-leger) App.jsx RECOLLÉ (scripts/_source-app.cjs) : creerArticleEnAttente vit dans src/ecrans/GestesDifferes.js, même code.
  const app = require('./_source-app.cjs').sourceAppCode(R);
  const debut = app.indexOf('async function creerArticleEnAttente(');
  // La fonction entière : de sa déclaration à l'accolade qui ferme son corps.
  const src = (() => { if (debut < 0) return ''; const a = app.indexOf('{', debut); let n = 0; for (let k = a; k < app.length; k++) { if (app[k] === '{') n++; else if (app[k] === '}') { n--; if (!n) return app.slice(debut, k + 1); } } return ''; })();
  ok(!!src, 'creerArticleEnAttente trouvée');
  const jouer = async ({ marquer, ecritOk }) => {
    const j = { cle: 0, marque: 0, ecrit: null, store: {} };
    const deps = {
      numeroEcritActif: () => false, numerotationPermise: () => true, isCloudReady: () => true, assurerVersionNumerotation: async () => true,
      numerosServisLus: async () => ({ cles: new Set(['1']), int: [1] }), cleNum: (x) => String(x), prochainLibre: () => 2, prefixeNumeros: () => '',
      load: (k, d) => (k in j.store ? j.store[k] : d), chargerPublie: (k, d) => (k in j.store ? j.store[k] : d), save: (k, v) => { j.store[k] = v; }, entreePool: (n) => n, triPool: () => 0, emettreClesRelues: () => {},
      cleMarqueVendeur: () => { j.cle++; return 'cle-vendeur'; }, STUDIO_BASE: {}, window: { dispatchEvent: () => {} }, CustomEvent: class {},
      // (15 déc., publier-prepare-robot) la description type posée à la création : voisins neutres (aucune description type réglée).
      CLE_PUBLIER_REGLAGES: 'vrm_publier_reglages', descriptionTypePour: () => '', prPoserDescriptionType: (f) => f,
      __imp: async (m) => m.includes('filigraneCle') ? { nouvelId: () => 4242 }
        : m.includes('photos.js') ? { marquerPhotosCle: async (ph) => { j.marque++; return ph.map((x) => x + '#M'); } }
        : m.includes('studioPhoto') ? { ajouterPhotosDossier: async (_b, _c, _n, l) => { j.ecrit = l.map((x) => x.img); return { ok: ecritOk }; } } : {},
    };
    const f = new Function(...Object.keys(deps), src.replace(/\bimport\(/g, '__imp(') + '\nreturn creerArticleEnAttente;')(...Object.values(deps));
    const r = await f({ titre: 'T', photos: ['data:image/jpeg;base64,AA', 'data:image/jpeg;base64,BB'], ...(marquer === undefined ? {} : { marquer }), photosDe: async () => null });
    return { r, j };
  };
  if (src) {
    let e1 = null, e2 = null;
    try { e1 = await jouer({ marquer: false, ecritOk: true }); } catch (e) { console.log('    (' + String(e && e.message).slice(0, 160) + ')'); }
    try { e2 = await jouer({ marquer: undefined, ecritOk: false }); } catch (e) { console.log('    (' + String(e && e.message).slice(0, 160) + ')'); }
    ok(!!e1 && e1.r.ok && e1.j.marque === 0 && e1.j.cle === 0, 'éteint : aucune marque posée, aucune clé créée');
    ok(!!e1 && !e1.r.fiche.marqueId && !e1.r.fiche.marquees, 'éteint : ni identifiant de marque, ni « marquées » sur la fiche');
    ok(!!e1 && JSON.stringify(e1.j.ecrit) === JSON.stringify(['data:image/jpeg;base64,AA', 'data:image/jpeg;base64,BB']), 'éteint : les photos écrites telles quelles');
    ok(!!e2 && e2.j.marque === 1 && e2.r.fiche.marquees === true, 'allumé (défaut) : la marque est posée, la fiche le dit');
    ok(!!e2 && e2.r.photosOk === false && Array.isArray(e2.r.finales) && e2.r.finales.every((x) => /#M$/.test(x)) && e2.r.finales.length === 2, 'enregistrement raté : la création rend les images marquées (finales)');
  }
  const ea = sansCommentaires(lire('src/enAttente/EnAttente.jsx'));
  ok(/creerArticleEnAttente\(\{[^}]*\bmarquer\b/.test(ea), 'EnAttente passe SON réglage « marquer » à la création');
  ok(/r\.finales[\s\S]{0,200}refCree\.current = \{ numero: r\.numero, fiche: r\.fiche, finales \}/.test(ea), '« Réessayer » garde les images rendues par la création (r.finales)');
}

// ── F ───────────────────────────────────────────────────────────────────────
console.log('F. Favoris pilotés : une réponse pour l’ancien compte n’est jamais affichée sous le nouveau');
{
  const pf = sansCommentaires(lire('src/favorisPilote/PiloteFavoris.jsx'));
  ok(/uidRef\.current = uid/.test(pf), 'le compte affiché est tenu à jour à chaque rendu');
  for (const [lect, pose] of [['lireFile', 'setVue'], ['lireApercu', 'setApercu']]) {
    const m = new RegExp('const (\\w+) = await ' + lect + '\\((\\w+)\\);([^\\n]*?)' + pose + '\\(').exec(pf);
    ok(!!m && new RegExp('if \\(uidRef\\.current !== ' + m[2] + '(?: \\|\\| n !== seq\\w+\\.current)?\\) return;').test(m[3]), `${lect} : la réponse est jetée si le compte a changé avant ${pose}`);
  }
  const la = corps(pf, 'const lancer = async');
  const iConf = la.indexOf('await askConfirm('), iDep = la.indexOf('deposer(');
  ok(iConf >= 0 && iDep > iConf && /uidRef\.current !== \w+/.test(la.slice(iConf, iDep)), 'Envoyer : le compte est revérifié après la confirmation, avant le dépôt');
}

// ── G ───────────────────────────────────────────────────────────────────────
console.log('G. « Tout réafficher » ne dit pas « réaffichés » quand la base a refusé');
{
  const reg = lire('src/ecrans/Reglages.jsx');
  const i = reg.indexOf('const toutAfficher = async () =>');
  const src = i < 0 ? '' : 'const toutAfficher = async () => ' + corps(reg, 'const toutAfficher = async () =>');
  const jouer = async (reponse) => {
    const j = { retires: [], caches: [], toasts: [], ecrits: [], corps: null };
    const deps = {
      askConfirm: async () => true, setRemise: () => {}, setHiddenAccts: (x) => j.caches.push(x), modifierMasques: (f) => { j.caches.push(typeof f === 'function' ? f(['1']) : f); j.ecrits.push('vinted_accounts_hidden'); }, setRetires: (x) => j.retires.push(x),
      save: (k, v) => j.ecrits.push(k), toast: (t) => j.toasts.push(String(t)), tr: (k) => 'tr:' + k, refreshAccounts: async () => {},
      SUPABASE_URL: 'http://banc', sbAuth: (x) => ({ ...(x || {}) }), withOwner: (r) => ({ updated_at: 'T', ...r }),
      fetch: async (_u, o) => { j.corps = JSON.parse(o.body); if (reponse === 'coupure') throw new TypeError('Failed to fetch'); return { ok: reponse < 300, status: reponse }; },
    };
    const f = new Function(...Object.keys(deps), src + '\nreturn toutAfficher;')(...Object.values(deps));
    await f();
    return j;
  };
  if (!src) ok(false, 'toutAfficher introuvable');
  else {
    for (const rep of [401, 503, 'coupure']) {
      let j = null; try { j = await jouer(rep); } catch (e) { console.log('    (' + String(e && e.message).slice(0, 160) + ')'); }
      ok(!!j && !j.retires.length && !j.caches.length && !j.ecrits.includes('vinted_accounts_hidden') && !j.ecrits.includes('vinted_accounts_blocked'), `base ${rep} : rien n'est réaffiché`);
      ok(!!j && !j.toasts.some((t) => /réaffich|tousComptesSontReaffiches/i.test(t)) && j.toasts.some((t) => /toutAfficher\.echec/.test(t)), `base ${rep} : l'échec est dit, jamais « réaffichés »`);
    }
    let j = null; try { j = await jouer(204); } catch (e) { console.log('    (' + String(e && e.message).slice(0, 160) + ')'); }
    // (12 déc., langues) le message vient de `tr('td.tousComptesSontReaffiches')` (le banc rend « tr:clé ») ; son français est relu.
    const frRea = /"td\.tousComptesSontReaffiches":\s*"[^"]*réaffich/i.test(lire('src/i18n/langues/fr/textesEnDur.js') || '');
    ok(!!j && j.retires.length === 1 && j.caches.length === 1 && j.toasts.some((t) => /réaffich|tr:td\.tousComptesSontReaffiches/i.test(t)) && frRea, 'base 204 : tout est réaffiché, et dit');
    ok(!!j && j.corps && j.corps.updated_at === 'T', 'l’écriture passe par withOwner (updated_at estampillé, §4.3)');
  }
}

console.log(ko ? `\n✗ ${ko} contrôle(s) rouge(s)` : '\n✓ audit-reglages-donnees vert');
process.exit(ko ? 1 : 0);
})();
