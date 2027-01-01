// ══════════════════════════════════════════════════════════════════════════════
// AUDIT : SAUVEGARDER, RESTAURER, MASQUER — LE RÉGLAGE AGIT VRAIMENT (1er janv. 2027)
//         node scripts/audit-reglages-appliques-2.cjs   (BAVARD=1 : tout dire ; --prouve : chaque mutation doit rougir)
// Les gestes de Paramètres → Données et sécurité sont EXÉCUTÉS : le vrai `onExport`, le vrai `onImport` et le vrai
// `restaurerToutTelecharger`, extraits des écrans, contre une fausse base à la forme PostgREST (filtres, `data->>rev`, Prefer).
//   E  le fichier : aucun secret, relu à l'identique dans un compte neuf ;
//   R  la restauration : rien d'un autre appareil perdu, aucun N° en arrière ni en double, rien de saisi depuis effacé,
//      « restaurée » seulement si la base l'a écrit, fichier abîmé refusé et dit, lecture seule dite ;
//   T  « Restaurer Tout télécharger » : une sauvegarde d'une autre numérotation est refusée ;
//   M  un achat masqué sort des totaux, réaffiché il revient ; S les deux portées « déconnecter ».
// Déjà prouvés ailleurs (cités dans docs) : audit-prix-achat-recu, audit-purge-inactifs, audit-restauration, audit-corbeille,
// audit-connexion-mfa, audit-comptes-securite, audit-ebay-etiquette-achat. Le reste à l'écran : bancs/reglages-appliques-2.
// Données inventées, aucun réseau. VRM_RACINE=<arbre> juge un autre arbre.
// ══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), url = require('url'), os = require('os'), cp = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const F = 'src/restaurerFichier.js', A = 'src/App.jsx';
  const MUT = {
    'écriture sans relire la ligne': [F, 'const f = fusion(n.data);', 'const f = fusion({});'],
    'rev oublié': [F, 'const ligne = { ...data, rev: (n.rev == null ? 0 : n.rev) + 1 };', 'const ligne = { ...data };'],
    'devancé pris pour écrit': [F, "if (r && r.devance) continue;", "if (r && r.devance) return { etat: 'ok', data, conflits };"],
    'compte neuf : PATCH au lieu de créer': [F, 'n.existe ? await ecrire(ligne, n.rev) : await creer(ligne)', 'await ecrire(ligne, n.rev)'],
    'N° redonné à un autre article': [F, 'if (autre) {', 'if (false) {'],
    'la fiche du fichier gagne': [F, 'if (id in out) continue;', ''],
    'pool du fichier seul': [F, 'data[k] = unionPool(v, a, cleNum); continue;', 'data[k] = v; continue;'],
    'prix saisis depuis effacés': [F, "if (k === CLE_PRIX) {\n      const out = { ...(a || {}) };", "if (k === CLE_PRIX) {\n      const out = {};"],
    'mois déclarés depuis effacés': [F, 'data[k] = { ...v, ...(a || {}) }; continue;', 'data[k] = v; continue;'],
    'forme abîmée acceptée': [F, "export const fichierAbime = (cles) => !estObjet(cles)", 'export const fichierAbime = () => false; export const _v = (cles) => !estObjet(cles)'],
    'numérotation pas comparée': [F, 'if (ici == null) return false;', 'return false;'],
    'jetons dans le fichier': [A, 'const f=ALLEGER_AVANT_CLOUD[k]; keys[k]=sansSecrets(f?f(val):val);', 'keys[k]=val;'],
    'clé du widget dans le fichier': [A, "if(SANS_FICHIER.has(k)) return;", ''],
    'import sans point de retour': [A, "if(!pt.ok){ toast(tr('td.pointRestaurationNPas')); return; } }\n              const owner", "}\n              const owner"],
    'fiches de cet appareil oubliées': [F, 'const ici = local() || {};', 'const ici = {};'],
    'masque ignoré': ['src/achatsRetenus.js', "|| (masques && typeof masques.has === 'function' && masques.has(t))", ''],
  };
  let rate = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUT)) {
    const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-'));
    try {
      for (const d of ['src', 'api']) fs.cpSync(path.join(R, d), path.join(T, d), { recursive: true });
      for (const d of ['package.json']) fs.copyFileSync(path.join(R, d), path.join(T, d));
      const t = fs.readFileSync(path.join(T, f), 'utf8');
      if (t.split(de).length < 2) { rate++; console.log('  ❌ mutation introuvable : ' + nom); continue; }
      fs.writeFileSync(path.join(T, f), t.replace(de, () => vers));
      const r = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, VRM_RACINE: T }, encoding: 'utf8', timeout: 60000 });
      const rouge = r.status !== 0 && /❌/.test(r.stdout);
      if (!rouge) rate++;
      console.log(`  ${rouge ? '✅ rouge' : '❌ RESTE VERT'} : ${nom}${rouge ? ' — ' + (r.stdout.match(/❌ [^\n]*/) || [''])[0].slice(2, 130) : ''}`);
    } finally { fs.rmSync(T, { recursive: true, force: true }); }
  }
  console.log(rate ? `\n❌ ${rate} mutation(s) sans effet` : '\n✅ chaque mutation fait tomber l’audit');
  process.exit(rate ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!c || process.env.BAVARD) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + d : '')); };
const essai = async (m, f) => { try { await f(); } catch (e) { dit(false, m, 'contrôle cassé : ' + String((e && e.stack) || e).slice(0, 300)); } };
const imp = (f) => import(url.pathToFileURL(path.join(R, f)).href);
const APP = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
const REG = fs.readFileSync(path.join(R, 'src/ecrans/Reglages.jsx'), 'utf8');

// ── Extraire le VRAI code ────────────────────────────────────────────────────
const declaration = (t, nom) => {   // « const nom = … » au premier niveau, jusqu'à la ligne qui le ferme
  const i = t.indexOf(`\nconst ${nom} = `); if (i < 0) return '';
  const fin = t.indexOf('\n', i + 1), une = t.slice(i + 1, fin);
  if (/;\s*(\/\/.*)?$/.test(une)) return une;
  const m = /\n[\]}][)\]}]*;/.exec(t.slice(i + 1)); return m ? t.slice(i + 1, i + 1 + m.index + m[0].length) : '';
};
const geste = (nom) => {   // `onExport={…}` de <SettingsScreen …> : l'expression entre les accolades
  const i = APP.indexOf(`          ${nom}={`); const d = i + `          ${nom}={`.length;
  for (let p = d; (p = APP.indexOf('}', p)) >= 0; p++) { const code = APP.slice(d, p); if (!/\}\s*$/.test(code)) continue; try { new Function('return (' + code.replace(/import\('\.\//g, "__imp('./") + ')'); return code.replace(/import\('\.\//g, "__imp('./"); } catch (_) {} }
  throw new Error('geste introuvable : ' + nom);
};
const C_EXPORT = geste('onExport'), C_IMPORT = geste('onImport');

const MOI = '11111111-2222-3333-4444-555555555555';
// La fausse base : des lignes { id, owner, data, updated_at }, servies comme PostgREST.
function fausseBase(lignes) {
  const B = { lignes: lignes.map((l) => ({ owner: MOI, updated_at: '2026-12-01T00:00:00Z', ...l })), ecrits: [], avantEcrire: null, panne: false };
  B.main = () => (B.lignes.find((l) => l.id === 'main') || {}).data;
  B.fetch = async (u, o = {}) => {
    const q = new URL(u), m = o.method || 'GET', prefer = String((o.headers || {}).Prefer || '');
    const rep = (s, d) => ({ ok: s < 300, status: s, json: async () => JSON.parse(JSON.stringify(d)), text: async () => JSON.stringify(d || '') });
    if (!q.pathname.startsWith('/rest/v1/')) return rep(404, {});
    if (B.panne) return rep(522, '<html>');
    if (/vinted_accounts/.test(q.pathname)) return rep(200, [{ vinted_user_id: '900', login: 'vendeur_invente', domain: 'www.vinted.fr' }]);
    const filtre = () => B.lignes.filter((l) => [...q.searchParams].every(([k, v]) => {
      if (['select', 'order', 'limit', 'on_conflict'].includes(k)) return true;
      if (k === 'and') return v.slice(1, -1).split(',').every((x) => !new RegExp('^' + x.replace(/^id\.not\.like\./, '').replace(/\\_/g, '_').replace(/[*%]/g, '.*') + '$').test(l.id));
      if (k === 'or') return v.slice(1, -1).split(',').some((x) => new RegExp('^' + x.replace(/^id\.like\./, '').replace(/\\_/g, '_').replace(/[*%]/g, '.*') + '$').test(l.id));
      const val = k === 'data->>rev' ? (l.data.rev == null ? null : String(l.data.rev)) : l[k];
      return v === 'is.null' ? val == null : v.startsWith('eq.') ? String(val) === decodeURIComponent(v.slice(3)) : true;
    }));
    if (m === 'GET') return rep(200, filtre());
    if (B.avantEcrire) { const f = B.avantEcrire; B.avantEcrire = null; f(B); }
    const corps = JSON.parse(o.body); B.ecrits.push({ m, corps });
    const rendu = (l) => (/return=representation/.test(prefer) ? rep(m === 'POST' ? 201 : 200, l.map((x) => ({ id: x.id, updated_at: x.updated_at }))) : rep(204, null));
    if (m === 'PATCH') { const l = filtre(); for (const x of l) Object.assign(x, JSON.parse(JSON.stringify(corps))); return rendu(l); }
    const neuves = [].concat(corps); if (neuves.some((n) => B.lignes.some((l) => l.id === n.id))) return rep(409, {});
    B.lignes.push(...neuves); return rendu(neuves);
  };
  return B;
}

(async () => {
  const FN = await imp('src/fusionNuage.js'), TT = await imp('src/toutTelecharger.js'), AR = await imp('src/achatsRetenus.js'), SC = await imp('src/securiteCompte.js');
  const cleNum = (n) => String(n == null ? '' : n).trim().toUpperCase().replace(/^0+(?=\d)/, '');
  // Un navigateur : stockage, toasts, fichier choisi ; `local` est ce qu'il porte, `nuageVu` ce qu'il a lu au démarrage.
  function navigateur(B, { local = {}, version = null, ferme = false, dit: reponse = true, vu: vuDonne = undefined } = {}) {
    const st = new Map(Object.entries(local).map(([k, v]) => [k, JSON.stringify(v)]));
    const N = { toasts: [], demandes: [], recharge: false, points: 0, fichier: null, pointKO: false, st, lit: (k) => (st.has(k) ? JSON.parse(st.get(k)) : undefined) };
    const vu = JSON.parse(JSON.stringify(B.main() || {}));
    const S = {
      localStorage: { getItem: (k) => (st.has(k) ? st.get(k) : null), setItem: (k, v) => st.set(k, String(v)), removeItem: (k) => st.delete(k) },
      document: { createElement: () => { const e = { click() { N.element = e; }, remove() {} }; return e; }, body: { appendChild() {} } },
      location: { reload: () => { N.recharge = true; } }, URL: { createObjectURL: (b) => { N.blob = b; return 'blob:x'; }, revokeObjectURL() {} }, Blob, setTimeout: () => 0,
      fetch: B.fetch, fetchBorne: (f, u, o) => f(u, o), DELAI_LECTURE_MS: 1, SUPABASE_URL: 'https://base.invalid', SUPABASE_ROW: 'main', AUTH: { user: { id: MOI }, session: { access_token: 'j' } },
      sbAuth: (h) => ({ ...h }), withOwner: (x) => ({ ...x, owner: MOI }), prefixeLike: (x) => x.replace(/_/g, '\\_') + '*', jourParis: () => '2027-01-01', motsVendeur: () => ({ noms: 'articles' }),
      tr: (k, v) => k + (v ? ' ' + JSON.stringify(v) : ''), toast: (m) => N.toasts.push(m), EXPORT_FERME: 'ferme',
      askConfirm: async (o) => { N.demandes.push(typeof o === 'string' ? o : [o.title, o.desc].join('\n')); return reponse; },
      lectureSeuleActive: () => ferme, isCloudReady: () => true, versionNumerotation: () => version,
      poserPoint: async () => { N.points++; return { ok: !N.pointKO }; }, cleNum, fusionnerLigne: FN.fusionnerLigne, baseFusion: () => (vuDonne || vu),
      load: (k, d) => (st.has(k) ? JSON.parse(st.get(k)) : d), save: (k, v) => st.set(k, JSON.stringify(v)),
      lireToutTelecharger: TT.lireSauvegarde, planRestauration: TT.planRestauration,
      choisirFichierJson: async () => N.fichier, __imp: (f) => imp('src/' + f.slice(2)),
    };
    for (const [k, v] of Object.entries(vus)) if (!(k in S)) S[k] = v;
    N.faire = (code) => new Function('S', `with (S) { ${code} }`)(S);
    return N;
  }
  // Les constantes de l'app dont les gestes se servent, lues dans App.jsx.
  const vus = {};
  const RF = fs.existsSync(path.join(R, 'src/restaurerFichier.js')) ? await imp('src/restaurerFichier.js') : {};
  vus.autreNumerotation = RF.autreNumerotation;
  const constantes = {};
  for (const f of fs.readdirSync(path.join(R, 'src'), { recursive: true })) if (/\.jsx?$/.test(f)) for (const m of fs.readFileSync(path.join(R, 'src', String(f)), 'utf8').matchAll(/const ([A-Z][A-Z0-9_]+)\s*=\s*'([^'\n]*)'/g)) constantes[m[1]] = m[2];
  const portee = new Proxy(constantes, { has: (t, k) => typeof k === 'string' && !(k in globalThis), get: (t, k) => t[k] });
  const evalue = (src) => new Function('S', `with (S) { ${src}; return [typeof SYNC_KEYS !== 'undefined' ? SYNC_KEYS : null]; }`)(portee)[0];
  const SYNC = evalue(declaration(APP, 'SYNC_KEYS')).flat().filter(Boolean);
  vus.SYNC_KEYS = SYNC;
  dit(SYNC.includes('vinted_annonce_numeros') && SYNC.length > 100, '0 la liste SYNC_KEYS se lit');
  const noms = ['ALLEGER_AVANT_CLOUD', 'revDe', 'lireLocalSync', 'lireNuageComplet', 'ecrireMainCas', 'creerMain', 'codeRefusNumeros', 'SAUVEGARDE_AVANT_REMISE'];
  const communs = noms.map((n) => declaration(APP, n)).filter(Boolean).join('\n') + '\n' + declaration(APP, 'sansJetons');
  const geste2 = (N, code) => N.faire(`${communs}\nreturn (${code})`);
  const importer = async (N, texte) => { N.element = null; geste2(N, C_IMPORT)(); if (N.element) await N.element.onchange({ target: { files: [{ text: async () => texte }] } }); return N; };
  const exporter = async (N) => { await geste2(N, C_EXPORT)(); return N.blob ? N.blob.text() : ''; };

  // ── E · le fichier, aller-retour ────────────────────────────────────────────
  const VENDEUR = {
    vinted_used_numeros: ['1', '2', '3', 'B12'], vinted_annonce_numeros: { a1: { numero: '1', buyPrice: '20' }, a2: { numero: '2' }, a3: { numero: 'B12', note: 'boîte' } },
    vinted_buyprice_by_num: { 1: '20', 2: '15,5' }, vrm_urssaf_declare: { '2026-11': { ca: 120 } }, vrm_notes_paires: { 'n:1': 'semelle' }, vrm_prenom: 'Prénom', vrm_objectif_mois: 500, vinted_purchases_hidden: ['700'],
  };
  const fichierTexte = async () => {
    const B = fausseBase([{ id: 'main', data: { ...VENDEUR, rev: 4 } }, { id: 'harvest_900_inbox', data: { n: 1, session: { access_token: 'SECRET-PROFOND' } } }, { id: 'ebay_tokens', data: { refresh_token: 'SECRET-EBAY' } }, { id: 'push_subs', data: { x: 'SECRET-PUSH' } }]);
    const N = navigateur(B, { local: { ...VENDEUR, vrm_widget_token: 'SECRET-WIDGET', vrm_sms_token: 'SECRET-SMS', vinted_accounts: [{ vinted_user_id: '900', login: 'vendeur_invente', access_token: 'SECRET-A', refresh_token: 'SECRET-R', csrf_token: 'SECRET-C' }] } });
    return { texte: await exporter(N), N };
  };
  await essai('E1 exporter', async () => {
    const { texte, N } = await fichierTexte(); const d = JSON.parse(texte || '{}');
    dit(d._cancale_backup === 3 && d.complet === true, 'E1 « Sauvegarde complète » donne un fichier complet', N.toasts.join(' | '));
    dit(!!texte && !/SECRET/.test(texte), 'E2 aucun secret dans le fichier', (texte.match(/SECRET-\w+/g) || []).join());
    dit(Object.keys(VENDEUR).every((k) => JSON.stringify(d.keys && d.keys[k]) === JSON.stringify(VENDEUR[k])), 'E3 tout ce qu’il a saisi est dans le fichier', Object.keys(VENDEUR).filter((k) => JSON.stringify(d.keys[k]) !== JSON.stringify(VENDEUR[k])).join());
    // Compte NEUF : pas encore de ligne `main`.
    const B2 = fausseBase([]), N2 = await importer(navigateur(B2), texte), m = B2.main();
    const perdu = Object.keys(VENDEUR).filter((k) => !FN.egal(m && m[k], VENDEUR[k]));
    dit(!!m && !perdu.length, 'E4 restauré dans un compte NEUF, tout revient à l’identique', m ? 'perdu : ' + perdu.join() : 'rien écrit dans la base, et l’écran dit : ' + N2.toasts.slice(-1));
    dit(!N2.recharge || !!m, 'E5 « restaurée » n’est dit que si la base l’a écrit', N2.toasts.slice(-1)[0]);
    dit(N2.lit('vrm_prenom') === 'Prénom', 'E6 un réglage en texte se relit sur l’appareil', String(N2.st.get('vrm_prenom')));
  });
  await essai('E7 panne', async () => {
    const B = fausseBase([{ id: 'main', data: VENDEUR }]); B.panne = true; const N = navigateur(B, { local: VENDEUR }); const t = await exporter(N);
    dit(JSON.parse(t).complet === false && N.st.get('vinted_last_backup') === undefined, 'E7 base muette ⇒ le fichier se dit incomplet, la date de sauvegarde n’est pas posée');
  });

  // ── R · restaurer un VIEUX fichier ──────────────────────────────────────────
  const VIEUX = JSON.stringify({ _cancale_backup: 3, exportDate: '2026-10-20T00:00:00Z', keys: {
    vinted_used_numeros: ['1', '2', '7'], vinted_annonce_numeros: { a1: { numero: '9' }, a2: { numero: '2' }, vieux7: { numero: '7' } },
    vinted_buyprice_by_num: { 2: '11', 7: '70' }, vrm_urssaf_declare: { '2026-09': { ca: 50 }, '2026-11': { ca: 1 } }, vrm_objectif_mois: 999 } });
  const LOCAL = { vinted_used_numeros: ['1', '2', '7', '8'], vinted_annonce_numeros: { a1: { numero: '1' }, neuf7: { numero: '7', manuelAt: 1 } }, vinted_buyprice_by_num: { 1: '20', 7: '44' }, vrm_urssaf_declare: { '2026-11': { ca: 120 } }, vrm_objectif_mois: 500 };
  const avecAutre = () => fausseBase([{ id: 'main', data: { ...JSON.parse(JSON.stringify(LOCAL)), rev: 10 } }]);
  await essai('R1 vieux fichier', async () => {
    const B = avecAutre(); const N = navigateur(B, { local: LOCAL });
    // Un AUTRE appareil a donné le N° 9, saisi un prix et avancé la ligne depuis le démarrage de celui-ci.
    Object.assign(B.main(), { rev: 11, vinted_used_numeros: ['1', '2', '7', '8', '9x'], vrm_format_colis: { mode: 'moi' } });
    B.main().vinted_annonce_numeros.autre = { numero: '9x' }; B.main().vinted_buyprice_by_num['9X'] = '33';
    await importer(N, VIEUX); const d = B.main();
    dit(!!d.vinted_annonce_numeros.autre && d.vinted_used_numeros.map(String).includes('9x') && d.vinted_buyprice_by_num['9X'] === '33', 'R1 un N° et un prix posés sur un AUTRE appareil survivent à la restauration', JSON.stringify(d.vinted_annonce_numeros));
    dit(FN.egal(d.vrm_format_colis, { mode: 'moi' }) && Number(d.rev) === 12, 'R2 la ligne est relue puis écrite sous condition (rev avance)', 'rev ' + d.rev);
    dit(d.vinted_annonce_numeros.a1.numero === '1', 'R3 un N° en place n’est jamais remplacé par celui du fichier');
    dit(d.vinted_annonce_numeros.a2 && d.vinted_annonce_numeros.a2.numero === '2', 'R4 une fiche perdue revient');
    const sept = Object.entries(d.vinted_annonce_numeros).filter(([, f]) => cleNum(f.numero) === '7').map(([k]) => k);
    dit(sept.join() === 'neuf7', 'R5 un N° porté ici par un autre article n’est jamais redonné (deux articles sous un N°)', 'N° 7 : ' + sept.join());
    dit(['1', '2', '7', '8', '9x'].every((n) => d.vinted_used_numeros.map(String).includes(n)), 'R6 le pool ne rétrécit jamais', d.vinted_used_numeros.join());
    dit(d.vinted_buyprice_by_num['1'] === '20' && d.vinted_buyprice_by_num['2'] === '11' && d.vinted_buyprice_by_num['7'] === '44', 'R7 prix d’achat : ceux saisis depuis restent, les perdus reviennent, aucun posé sur un autre article', JSON.stringify(d.vinted_buyprice_by_num));
    dit(d.vrm_urssaf_declare['2026-11'].ca === 120 && !!d.vrm_urssaf_declare['2026-09'], 'R8 un mois déclaré depuis reste tel que déclaré', JSON.stringify(d.vrm_urssaf_declare));
    dit(d.vrm_objectif_mois === 999 && N.recharge && N.points === 1, 'R9 le réglage du fichier est posé, après un point de retour, puis l’app se recharge');
    dit(N.demandes.length === 1 && /conflits/.test(N.demandes[0]), 'R10 la confirmation dit ce qui est laissé de côté', N.demandes[0]);
  });
  await essai('R11 non', async () => {
    const B = avecAutre(), avant = JSON.stringify(B.lignes); const N = await importer(navigateur(B, { local: LOCAL, dit: false }), VIEUX);
    dit(N.demandes.length === 1 && JSON.stringify(B.lignes) === avant && FN.egal(N.lit('vrm_objectif_mois'), 500) && !N.recharge, 'R11 « Annuler » ⇒ rien n’est écrit, nulle part');
  });
  await essai('R12 devancé', async () => {
    const B = avecAutre(); const N = navigateur(B, { local: LOCAL });
    B.avantEcrire = (b) => { const m = b.main(); m.rev = 30; m.vinted_used_numeros = [...m.vinted_used_numeros, '55']; m.vinted_annonce_numeros = { ...m.vinted_annonce_numeros, pendant: { numero: '55' } }; };
    await importer(N, VIEUX); const d = B.main();
    dit(!!d.vinted_annonce_numeros.pendant && d.vrm_objectif_mois === 999 && d.rev === 31, 'R12 un N° donné PENDANT la restauration survit, et la restauration passe', JSON.stringify([d.rev, d.vinted_annonce_numeros.pendant, d.vrm_objectif_mois]));
  });
  await essai('R13 échecs', async () => {
    const B = avecAutre(); const N = navigateur(B, { local: LOCAL }); B.panne = true; await importer(N, VIEUX);
    dit(!N.recharge && /pasEnregistree/.test(N.toasts.slice(-1)[0]) && N.lit('vrm_objectif_mois') === 500, 'R13 la base ne répond pas ⇒ dit, rien de changé sur l’appareil', N.toasts.join(' | '));
    const B2 = avecAutre(), N2 = navigateur(B2, { local: LOCAL }); N2.pointKO = true; await importer(N2, VIEUX);
    dit(!B2.ecrits.length && !N2.recharge, 'R14 sans point de retour, rien n’est écrit');
    for (const [nom, t] of [['coupé au milieu', VIEUX.slice(0, 90)], ['autre chose', '{"bonjour":1}'], ['N° en liste', JSON.stringify({ _cancale_backup: 3, keys: { vinted_annonce_numeros: [], vinted_used_numeros: ['1'] } })], ['pool en texte', JSON.stringify({ _cancale_backup: 3, keys: { vinted_used_numeros: 'x' } })]]) {
      const B3 = avecAutre(), N3 = await importer(navigateur(B3, { local: LOCAL }), t);
      dit(!B3.ecrits.length && !N3.recharge && /fichierSauvegardeInvalide/.test(N3.toasts.slice(-1)[0] || ''), `R15 fichier abîmé (${nom}) ⇒ refusé et dit en clair`, N3.toasts.join(' | ') + ' · écritures ' + B3.ecrits.length);
    }
    const B4 = avecAutre(), N4 = await importer(navigateur(B4, { local: LOCAL, ferme: true }), VIEUX);
    dit(!B4.ecrits.length && /ferme/.test(N4.toasts[0] || ''), 'R16 sans abonnement, la restauration se dit fermée avant de commencer', N4.toasts.join(' | '));
    const B5 = avecAutre(), N5 = await importer(navigateur(B5, { local: LOCAL, version: 2 }), VIEUX);
    dit(!B5.ecrits.length && !N5.recharge, 'R17 un fichier d’avant la remise à zéro des N° est refusé');
  });

  await essai('R18 nuage vidé', async () => {
    const B = fausseBase([{ id: 'main', data: { rev: 3 } }]); const N = navigateur(B, { local: LOCAL, vu: LOCAL });
    await importer(N, VIEUX); const d = B.main();
    dit(d.vinted_annonce_numeros.a1.numero === '1' && !!d.vinted_annonce_numeros.neuf7 && !d.vinted_annonce_numeros.vieux7 && !!d.vinted_annonce_numeros.a2, 'R18 le nuage a perdu les fiches : le N° de cet appareil gagne encore sur le fichier', JSON.stringify(d.vinted_annonce_numeros));
  });
  // ── T · « Restaurer Tout télécharger » ──────────────────────────────────────
  await essai('T1', async () => {
    const i = REG.indexOf('async function restaurerToutTelecharger()'), code = REG.slice(i, REG.indexOf('\n}\n', i) + 2);
    const joue = async (version, texte) => { const B = avecAutre(), N = navigateur(B, { local: LOCAL, version }); N.fichier = { text: async () => texte }; await N.faire(`${communs}\n${code}\nreturn restaurerToutTelecharger`)(); return N; };
    const avant = await joue(2, JSON.stringify({ _cancale_backup: 3, keys: { vinted_used_numeros: ['400', '552'], vinted_annonce_numeros: { z: { numero: '552' } } } }));
    dit(FN.egal(avant.lit('vinted_used_numeros'), LOCAL.vinted_used_numeros), 'T1 une sauvegarde d’avant la remise à zéro ne remet pas ses anciens N°', String(avant.lit('vinted_used_numeros')));
    const bon = await joue(null, VIEUX);
    dit(bon.lit('vinted_annonce_numeros').a2 && bon.lit('vrm_objectif_mois') === 500 && bon.demandes.length === 1, 'T2 le bon fichier ajoute ce qui manque, après confirmation, sans rien remplacer');
  });

  // ── M, S ────────────────────────────────────────────────────────────────────
  await essai('M1', async () => {
    const A = [{ transaction_id: 700, title: 'x' }, { transaction_id: 701, title: 'x' }];
    const ids = (m) => AR.achatsRetenus(A, { masques: new Set(m) }).map((o) => o.transaction_id).join();
    dit(ids([]) === '700,701' && ids(['700']) === '701', 'M1 un achat masqué sort des achats retenus, réaffiché il revient', ids([]) + ' / ' + ids(['700']));
  });
  await essai('S1', async () => {
    const joue = async (f, s) => { let u = ''; const r = await f({ fetch: async (x) => { u = x; if (!s) throw new Error('coupé'); return { status: s }; }, url: '', apikey: 'k', jeton: 'j' }); return u.split('scope=')[1] + ':' + r; };
    const l = [await joue(SC.deconnecterAutres, 204), await joue(SC.deconnecterAutres, 503), await joue(SC.deconnecterAutres, 0), await joue(SC.deconnecterPartout, 204), await joue(SC.deconnecterPartout, 401)].join(' ');
    dit(l === 'others:ok others:injoignable others:injoignable global:ok global:refuse', 'S1 « les autres » et « partout » ferment la bonne portée, un échec n’est jamais « fait »', l);
  });

  console.log(ko ? `\n${ok} contrôle(s) OK, ${ko} en échec` : `\n✅ ${ok} contrôle(s) OK`);
  process.exit(ko ? 1 : 0);
})();
