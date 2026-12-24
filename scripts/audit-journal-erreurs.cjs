// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE JOURNAL DES ERREURS, SANS DONNÉE PERSONNELLE (22 déc. 2026)
//        node scripts/audit-journal-erreurs.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Le VRAI api/compte.js (`mode=erreurs`) est EXÉCUTÉ contre une fausse base à la
// forme PostgREST (auth/v1/user, vinted_accounts, app_data : eq, like, gte,
// projection `data->signatures`, PATCH conditionnel sur `data->>rev`) :
//   J1 une erreur qui porte un e-mail, un jeton (JWT, `access_token=…`), SON pseudo
//      Vinted, un titre cité, une adresse avec identifiant, un montant, des chiffres
//      est rangée SANS eux ; la pile ne garde que NOTRE code (fichier:ligne:col) ;
//   J2 la même erreur (autres numéros de ligne, autre déploiement) = UNE entrée qui compte ;
//   J3 les plafonds tiennent : 20 erreurs nouvelles par jour, 200 occurrences par jour
//      (429, rien d'écrit au-delà) ; le lendemain, ça repart ;
//   J4 seul le propriétaire lit la liste (un vendeur : 403 ; un jeton forgé : 401) ;
//      la liste regroupe deux comptes sans jamais dire lesquels ;
//   J5 une lecture ratée (ses pseudos, sa ligne) n'écrit RIEN (503) ;
//   J6 aucun e-mail, aucune notification : seules la base et la connexion sont appelées ;
//   J7 l'app : un plantage noté part au journal ; 503 ⇒ gardé, 200 ⇒ retiré ; le filet
//      du voyant note (il ne se tait plus en silence) ;
//   J8 l'extension : son nettoyage (le vrai code de background.js, en vm), le script
//      de page en tête de CHAQUE script isolé, l'écoute réservée à notre extension,
//      le vidage au réveil ; capacité `erreursjournal` déclarée ;
//   J9 l'écran : « Erreurs récentes » dans Administration, textes par tr() en 5 langues.
// Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
if (process.argv.includes('--prouve')) {
  const { prouver } = require('./_mutations-audit.cjs');
  prouver(__filename, path.join(__dirname, '..'), {
    'pseudo gardé': [['api/_lib/journal-erreurs.js', "if (x.length >= 3) s = s.replace(new RegExp(echapperRe(x), 'gi'), '{pseudo}');", ''], ['api/_lib/journal-erreurs.js', "(/^[A-Za-z_$][A-Za-z_$]{0,23}$/.test(v) ? m : `${a}{valeur}${b}`)", 'm']],
    'chiffres gardés': [['api/_lib/journal-erreurs.js', ".replace(/\\d+/g, '#')", '']],
    'adresses gardées': [['api/_lib/journal-erreurs.js', "'{adresse}')", "'$$&')"]],
    'pile d’une page tierce gardée': [['api/_lib/journal-erreurs.js', 'if (!app && !ext) continue;', '']],
    'signature avec la ligne': [['api/_lib/journal-erreurs.js', ".replace(/:\\d+:\\d+$/, '');\n  let h", ";\n  let h"]],
    'plafond du jour retiré': [['api/_lib/journal-erreurs.js', 'if (recusJour >= PAR_JOUR) { refusees++; continue; }', '']],
    'plafond des nouvelles retiré': [['api/_lib/journal-erreurs.js', 'if (!avant && nouvellesJour >= NOUVELLES_PAR_JOUR) { refusees++; continue; }', '']],
    'liste ouverte à tous': [['api/_lib/journal-erreurs.js', "if (!proprio || proprio !== moi) return", "if (false) return"]],
    'lecture ratée = vide': [['api/_lib/journal-erreurs.js', "if (comptes === undefined) return { code: 503", "if (false) return { code: 503"], ['api/_lib/journal-erreurs.js', 'if (!r.ok) return undefined;\n    const j = await r.json().catch(() => null);\n    return Array.isArray(j) ? j : undefined;', 'if (!r.ok) return [];\n    const j = await r.json().catch(() => null);\n    return Array.isArray(j) ? j : [];']],
    'identité du corps crue': [['api/_lib/journal-erreurs.js', 'const owner = String(utilisateur.id).toLowerCase();', 'const owner = String((corps && corps.owner) || utilisateur.id).toLowerCase();']],
    'app : 503 = envoyé': [['src/plantages.js', "if (code === 200 || code === 429 || code === 400) {", 'if (true) {']],
    'extension : chiffres gardés': [['vinted-sync-extension/background.js', ".replace(/\\d+/g, '#').slice(0, 240);", '.slice(0, 240);']],
    'extension : erreurs d’autres scripts confiées': [['vinted-sync-extension/vrm-erreurs.js', 'if (!aNous || n >= 10) return;', 'if (n >= 10) return;']],
  }, ['vinted-sync-extension', 'scripts']);
  return;
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const { appeler } = require('./_monde-paiement.cjs');

const A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', P = '99999999-9999-4999-8999-999999999999';
const JETONS = { 'aa.bb.A': { id: A, email: 'julie.vend@exemple.test' }, 'aa.bb.B': { id: B, email: 'b@exemple.test' }, 'aa.bb.P': { id: P, email: 'p@exemple.test' } };
const SERVICE = 'sb_secret_journal';
let base, pannes, appels;
const reset = () => {
  base = { app_data: [], vinted_accounts: [{ owner: A, login: 'sneakjul92' }, { owner: B, login: 'bobshoes' }] };
  pannes = new Set(); appels = [];
};
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const params = (u) => new URL(u).searchParams;
const egal = (v, f) => { if (f == null) return true; const m = f.match(/^eq\.(.*)$/); return m ? String(v) === decodeURIComponent(m[1]) : true; };
global.fetch = async (u, o = {}) => {
  u = String(u); const m = (o.method || 'GET').toUpperCase();
  appels.push(m + ' ' + u);
  if (u.includes('/auth/v1/user')) {
    const j = String((o.headers && (o.headers.Authorization || o.headers.authorization)) || '').replace(/^Bearer /, '');
    return JETONS[j] ? json(JETONS[j]) : json({ msg: 'invalid' }, 401);
  }
  const q = params(u);
  if (u.includes('/rest/v1/vinted_accounts')) {
    if (pannes.has('comptes')) return json({}, 500);
    return json(base.vinted_accounts.filter((x) => egal(x.owner, q.get('owner'))).map((x) => ({ login: x.login })));
  }
  if (u.includes('/rest/v1/vrm_reglages')) return json([]);
  if (u.includes('/rest/v1/app_data')) {
    if (m === 'GET') {
      if (pannes.has('ligne')) return json({}, 500);
      const like = q.get('id') && q.get('id').startsWith('like.') ? q.get('id').slice(5).replace(/\*$/, '') : null;
      let l = base.app_data.filter((x) => egal(x.owner, q.get('owner')) && (like ? x.id.startsWith(like) : egal(x.id, q.get('id'))));
      const g = q.get('updated_at'); if (g && g.startsWith('gte.')) l = l.filter((x) => x.updated_at >= decodeURIComponent(g.slice(4)));
      if (/signatures:data->signatures/.test(q.get('select') || '')) return json(l.map((x) => ({ owner: x.owner, signatures: x.data.signatures })));
      return json(l.map((x) => ({ id: x.id, data: JSON.parse(JSON.stringify(x.data)) })));
    }
    if (pannes.has('ecriture')) return json({}, 500);
    const corps = JSON.parse(o.body);
    if (m === 'PATCH') {
      const l = base.app_data.filter((x) => egal(x.owner, q.get('owner')) && egal(x.id, q.get('id')) && egal(x.data.rev, q.get('data->>rev')));
      for (const x of l) { x.data = corps.data; x.updated_at = corps.updated_at; }
      return json(l.map((x) => ({ id: x.id })));
    }
    if (m === 'POST') {
      const out = [];
      for (const r of corps) if (!base.app_data.some((x) => x.owner === r.owner && x.id === r.id)) { base.app_data.push({ ...r }); out.push({ id: r.id }); }
      return json(out);
    }
  }
  return json({ erreur: 'inattendu ' + u }, 599);
};

const ERREUR_SALE = {
  source: 'app', ecran: 'ventes', version: '2026.12.22-1', navigateur: 'iOS Safari',
  message: `TypeError: Cannot read properties of undefined (reading 'title') pour "Nike Air Max 90 taille 42" de sneakjul92 <julie.vend@exemple.test> à https://www.vinted.fr/items/7712345-nike?ref=88 access_token=abc123secretvalue Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.c2lnbmF0dXJlLWludmVudGVl prix 45,00 € commande 98765`,
  pile: ['TypeError: x', '    at lireVente (https://vrm.center/assets/App-Bx81kQz9.js:12:3456)', '    at https://www.vinted.fr/assets/vinted-main.js?u=sneakjul92:1:2', '    at chrome-extension://abcdefghijklmnopabcdefghijklmnop/vrm-badge.js?x=1:88:9', '    at chrome-extension://zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz/autre.js:1:1'].join('\n'),
};
const poster = (compte, jeton, erreurs) => appeler(compte, { method: 'POST', mode: 'erreurs', headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, corps: { erreurs } });
const lister = (compte, jeton) => appeler(compte, { method: 'GET', mode: 'erreurs', headers: jeton ? { authorization: 'Bearer ' + jeton } : {} });
const ligneDe = (o) => base.app_data.find((x) => x.owner === o && x.id.startsWith('erreurs_journal_'));

(async () => {
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: SERVICE, VRM_OWNER_UID: P });
  const compte = (await import('file://' + path.join(R, 'api', 'compte.js'))).default;

  await essaie('J1', async () => {
    reset();
    const r = await poster(compte, 'aa.bb.A', [ERREUR_SALE]);
    const l = ligneDe(A);
    const tout = JSON.stringify(l && l.data);
    const fuites = ['julie.vend', 'exemple.test', 'sneakjul92', 'Nike', 'Air Max', 'vinted.fr', '7712345', 'abc123secret', 'eyJhbGci', '45,00', '98765', 'ref=88', 'zzzzzzzz', 'vinted-main'].filter((x) => tout.includes(x));
    dit(r.code === 200 && l && !fuites.length, 'J1 · e-mail, jeton, pseudo, titre, adresse, montant, chiffres : rien de tout ça n’est rangé', `HTTP ${r.code} · fuites : ${fuites.join(',') || 'aucune'}`);
    const e = l && Object.values(l.data.signatures)[0];
    dit(e && /reading 'title'/.test(e.message), '  le message reste lisible (le nom de propriété du code est gardé)', e && e.message);
    dit(e && JSON.stringify(e.cadres) === JSON.stringify(['lireVente App.js:12:3456']), '  la pile d’une erreur de l’app : NOTRE code seulement (vrm.center), fichier:ligne:colonne, ni page tierce ni extension', e && JSON.stringify(e.cadres));
    const rx = await poster(compte, 'aa.bb.A', [{ ...ERREUR_SALE, source: 'extension-page' }]);
    const ex = Object.values(ligneDe(A).data.signatures).find((x) => x.source === 'extension-page');
    dit(rx.code === 200 && ex && JSON.stringify(ex.cadres) === JSON.stringify(['vrm-badge.js:88:9', 'autre.js:1:1']), '  la pile d’une erreur de l’extension : ses cadres d’extension seulement (l’autre extension est écartée PAR elle, J8)', ex && JSON.stringify(ex.cadres));
    dit(e && JSON.stringify(e.versions) === '["2026.12.22-1"]' && JSON.stringify(e.ecrans) === '["ventes"]' && JSON.stringify(e.navigateurs) === '["iOS Safari"]' && e.source === 'app', '  version, écran, famille du navigateur, origine gardés', e && JSON.stringify({ v: e.versions, ec: e.ecrans, n: e.navigateurs }));
    const r2 = await poster(compte, 'aa.bb.A', [{ ...ERREUR_SALE, ecran: 'https://x.test/a@b.fr', navigateur: 'Mozilla/5.0 (iPhone; julie)', version: 'julie.vend@exemple.test' }]);
    const t2 = JSON.stringify(ligneDe(A).data);
    dit(r2.code === 200 && !/julie|x\.test|iPhone/.test(t2), '  un écran, un navigateur, une version qui portent une donnée : écartés (liste blanche)');
  });

  await essaie('J2', async () => {
    reset();
    for (const [i, lg] of [[1, '12:3456'], [2, '99:1'], [3, '4012:77']]) {
      await poster(compte, 'aa.bb.A', [{ source: 'app', message: `TypeError: e.map is not a function (ligne ${i * 1234})`, pile: `at lire (https://vrm.center/assets/App-v${i}Kq7xYz1.js:${lg})`, version: 'v' + i, ecran: 'ventes' }]);
    }
    const s = Object.values(ligneDe(A).data.signatures);
    dit(s.length === 1 && s[0].n === 3 && JSON.stringify(s[0].versions) === '["v1","v2","v3"]', 'J2 · la même erreur sur 3 déploiements (autres lignes, autres chiffres) : UNE entrée, n = 3', JSON.stringify(s.map((x) => [x.n, x.versions])));
    await poster(compte, 'aa.bb.A', [{ source: 'extension-fond', message: 'TypeError: e.map is not a function (ligne #)', pile: '' }]);
    dit(Object.keys(ligneDe(A).data.signatures).length === 2, '  la même phrase venue de l’extension : une autre entrée (l’origine compte)');
  });

  await essaie('J3', async () => {
    reset();
    const nouv = (i) => ({ source: 'app', message: `Erreur numéro ${'abcdefghijklmnopqrstuvwxyz'[i % 26]}${'abcdefghijklmnopqrstuvwxyz'[Math.floor(i / 26)]}`, pile: '' });
    let pris = 0;
    for (let k = 0; k < 3; k++) { const r = await poster(compte, 'aa.bb.A', Array.from({ length: 10 }, (_, j) => nouv(k * 10 + j))); if (r.code === 200) pris += r.corps.pris; }
    const n1 = Object.keys(ligneDe(A).data.signatures).length;
    const r = await poster(compte, 'aa.bb.A', [nouv(40)]);
    dit(pris === 20 && n1 === 20 && r.code === 429 && Object.keys(ligneDe(A).data.signatures).length === 20, 'J3 · 20 erreurs NOUVELLES par jour au plus ; la 21e : 429, rien d’écrit', `pris ${pris}, gardées ${n1}, puis HTTP ${r.code}`);
    let total = ligneDe(A).data.recusJour, dernier = 200;
    while (total < 260) { const x = await poster(compte, 'aa.bb.A', Array.from({ length: 10 }, () => nouv(0))); dernier = x.code; if (x.code !== 200) break; total += x.corps.pris; }
    dit(ligneDe(A).data.recusJour === 200 && dernier === 429, 'J3 · 200 occurrences par jour au plus, puis 429', `reçues ${ligneDe(A).data.recusJour}, dernier HTTP ${dernier}`);
    const rB = await poster(compte, 'aa.bb.B', [nouv(1)]);
    dit(rB.code === 200, '  le plafond est PAR vendeur : B n’est pas bloqué par A', `HTTP ${rB.code}`);
    // Le lendemain (jour de Paris), le compteur repart.
    ligneDe(A).data.jour = '2000-01-01';
    const rL = await poster(compte, 'aa.bb.A', [nouv(45)]);
    dit(rL.code === 200, '  le lendemain : ça repart', `HTTP ${rL.code}`);
  });

  await essaie('J4', async () => {
    reset();
    const e = { source: 'app', message: 'TypeError: x is undefined', pile: 'at f (https://vrm.center/assets/App-aaaaaa11.js:1:2)', ecran: 'colis', version: 'v9' };
    await poster(compte, 'aa.bb.A', [e]); await poster(compte, 'aa.bb.A', [e]); await poster(compte, 'aa.bb.B', [e]);
    const rv = await lister(compte, 'aa.bb.A');
    dit(rv.code === 403 && !JSON.stringify(rv.corps).includes('undefined'), 'J4 · un vendeur ne lit PAS la liste (403)', `HTTP ${rv.code}`);
    const rf = await lister(compte, 'eyJhbGciOiJIUzI1NiJ9.' + Buffer.from(JSON.stringify({ sub: P })).toString('base64url') + '.forge');
    dit(rf.code === 401, '  un jeton forgé au nom du propriétaire : 401', `HTTP ${rf.code}`);
    const rs = await lister(compte, null);
    dit(rs.code === 401, '  sans session : 401', `HTTP ${rs.code}`);
    const rp = await lister(compte, 'aa.bb.P');
    const l = rp.corps && rp.corps.erreurs;
    const t = JSON.stringify(rp.corps);
    dit(rp.code === 200 && l.length === 1 && l[0].n === 3 && l[0].comptes === 2 && l[0].premier && l[0].dernier && JSON.stringify(l[0].versions) === '["v9"]' && JSON.stringify(l[0].ecrans) === '["colis"]',
      'J4 · le propriétaire : une rangée, 3 fois, 2 comptes, première et dernière fois, version, écran', JSON.stringify(l && l[0]));
    dit(!t.includes(A) && !t.includes(B) && !t.includes('aaaaaaaa') && !t.includes('bbbbbbbb'), '  la liste ne dit jamais QUELS comptes');
    const rpost = await appeler(compte, { method: 'POST', mode: 'erreurs', query: { owner: B, uid: B }, headers: { authorization: 'Bearer aa.bb.A' }, corps: { owner: B, uid: B, erreurs: [{ ...e, owner: B }] } });
    dit(rpost.code === 200 && ligneDe(B).data.signatures[Object.keys(ligneDe(B).data.signatures)[0]].n === 1, '  un `owner` glissé dans le corps ne change rien (l’identité vient du jeton)');
    const r0 = await poster(compte, 'pas-un-jeton', [e]);
    dit(r0.code === 401, '  un envoi sans vrai jeton : 401', `HTTP ${r0.code}`);
  });

  await essaie('J5', async () => {
    for (const p of ['comptes', 'ligne']) {
      reset(); pannes.add(p);
      const r = await poster(compte, 'aa.bb.A', [ERREUR_SALE]);
      const ecrit = appels.filter((x) => /^(POST|PATCH) /.test(x) && x.includes('/rest/v1/'));
      dit(r.code === 503 && !ecrit.length && !base.app_data.length, `J5 · lecture ratée (${p === 'comptes' ? 'ses pseudos' : 'sa ligne'}) : 503, RIEN d’écrit`, `HTTP ${r.code}, ${ecrit.length} écriture(s)`);
    }
    reset(); pannes.add('ligne');
    const rp = await lister(compte, 'aa.bb.P');
    dit(rp.code === 503, '  la liste ne se lit pas : 503 (jamais « aucune erreur »)', `HTTP ${rp.code}`);
  });

  await essaie('J6', async () => {
    reset();
    await poster(compte, 'aa.bb.A', [ERREUR_SALE]); await lister(compte, 'aa.bb.P');
    const ailleurs = appels.filter((x) => !/https:\/\/[a-z]+\.supabase\.co\/(rest|auth)\/v1\//.test(x));
    dit(!ailleurs.length, 'J6 · aucun e-mail, aucune notification : seules la base et la connexion sont appelées', ailleurs.join(' | '));
    const imports = (fs.readFileSync(path.join(R, 'api/_lib/journal-erreurs.js'), 'utf8').match(/^import .*$/gm) || []).join('\n');
    dit(!/push|smtp|mail|alertes/i.test(imports), '  le module n’importe ni notification ni e-mail', imports.replace(/\n/g, ' | '));
    const route = (fs.readFileSync(path.join(R, 'api/compte.js'), 'utf8').match(/if \(mode === 'erreurs'\) \{[\s\S]*?\n  \}/) || [''])[0];
    dit(route && !/pousser|sendPush|mail/i.test(route), '  la route `mode=erreurs` ne pousse rien');
  });

  await essaie('J7', async () => {
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    globalThis.window = { addEventListener() {}, dispatchEvent() {} }; globalThis.CustomEvent = class { constructor(t) { this.type = t; } };
    globalThis.sessionStorage = { getItem: () => null };
    const P_ = await import('file://' + path.join(R, 'src', 'plantages.js') + '?j7');
    const err = new TypeError('Cannot read properties of null (reading \'prix\')'); err.stack = 'TypeError: x\n    at f (https://vrm.center/assets/App-abcdef12.js:3:4)';
    P_.noterPlantage(err, { ecran: 'argent', version: 'v1' });
    const file = () => JSON.parse(store.get('vrm_journal_erreurs_attente') || '[]');
    dit(file().length === 1 && file()[0].source === 'app' && file()[0].ecran === 'argent', 'J7 · l’app : un plantage noté entre dans la file du journal');
    let corps = null;
    await P_.viderJournal(async (c) => { corps = c; return 503; });
    dit(file().length === 1 && corps && corps.erreurs.length === 1, '  503 : gardé (il repartira)');
    await P_.viderJournal(async () => 200);
    dit(file().length === 0, '  200 : retiré');
    const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
    dit(/class FiletVoyant[\s\S]{0,400}componentDidCatch\(err\) \{ try \{ noterPlantage\(err/.test(app), '  le filet du voyant note son erreur (avant : `componentDidCatch() {}`, silencieux)');
    dit(/viderJournal\(posterJournal\)/.test(app) && /\/api\/compte\?mode=erreurs/.test(app), '  l’app vide la file vers `mode=erreurs` avec le même minuteur que les plantages');
  });

  await essaie('J8', async () => {
    const bg = fs.readFileSync(path.join(R, 'vinted-sync-extension/background.js'), 'utf8');
    // ⏸ (24 déc., train app 7) la partie extension du journal (oublis-22dec-b, sans version servie) part au train d'extension :
    // sautée et DITE tant que background.js ne la porte pas ; dès qu'il la porte, J8 juge comme avant (capacité comprise).
    if (!/function nettoyerErreurExt\(/.test(bg)) { console.log('⏸  J8 reporté : le journal des erreurs de l’extension part au train d’extension'); return; }
    const prendre = (nom) => { const i = bg.indexOf('function ' + nom + '('); if (i < 0) return ''; let j = bg.indexOf('\n}\n', i); return bg.slice(i, j + 2); };
    const ctx = { chrome: { runtime: { getURL: () => 'chrome-extension://abcdefghijklmnopabcdefghijklmnop/' } } }; vm.createContext(ctx);
    vm.runInContext(prendre('nettoyerErreurExt') + '\n' + prendre('pileErreurExt') + '\nthis.n = nettoyerErreurExt; this.p = pileErreurExt;', ctx);
    const n = ctx.n(ERREUR_SALE.message.replace('sneakjul92 ', ''));
    const fuites = ['julie.vend', 'vinted.fr', '7712345', 'eyJhbGci', 'Nike', '98765', 'secretvalue', '45'].filter((x) => n.includes(x));
    dit(typeof ctx.n === 'function' && !fuites.length, 'J8 · l’extension nettoie AVANT d’envoyer (le vrai code, en vm) : e-mail, adresse, jeton, titre, chiffres', fuites.join(',') || n);
    const p = ctx.p(ERREUR_SALE.pile);
    dit(p.split('\n').length === 1 && /vrm-badge\.js:88:9/.test(p) && !/vinted\.fr|\?x=1|zzzz/.test(p), '  sa pile : les cadres de CETTE extension seulement (ni la page, ni une autre extension), sans paramètre', p);
    dit(/self\.addEventListener\('error'/.test(bg) && /noterErreurJournal\(\{ source: 'extension-fond'/.test(bg) && /lance\('journalerreurs', \(\) => viderJournalErreurs\(\)\)/.test(bg), '  le service worker écoute `error` et `unhandledrejection`, et vide la file au réveil');
    dit(/msg\.type !== 'vrm_erreur_page'[\s\S]{0,120}sender\.id !== chrome\.runtime\.id/.test(bg), '  le message des pages n’est pris que de NOTRE extension');
    const man = JSON.parse(fs.readFileSync(path.join(R, 'vinted-sync-extension/manifest.json'), 'utf8'));
    const iso = man.content_scripts.filter((c) => c.world !== 'MAIN');
    dit(iso.length > 5 && iso.every((c) => c.js[0] === 'vrm-erreurs.js') && man.content_scripts.filter((c) => c.world === 'MAIN').every((c) => !c.js.includes('vrm-erreurs.js')), `  vrm-erreurs.js en tête des ${iso.length} scripts isolés (jamais dans le monde de la page)`);
    // Le script de page : seulement ce qui vient de NOTRE extension.
    const envoyes = [];
    const ecoute = {};
    const c2 = { chrome: { runtime: { getURL: () => 'chrome-extension://nous/', sendMessage: (m) => envoyes.push(m), lastError: null } }, location: { hostname: 'www.vinted.fr' }, addEventListener: (t, f) => { ecoute[t] = f; } };
    c2.globalThis = c2; vm.createContext(c2);
    vm.runInContext(fs.readFileSync(path.join(R, 'vinted-sync-extension/vrm-erreurs.js'), 'utf8'), c2);
    ecoute.error({ error: { message: 'de la page', stack: 'at https://www.vinted.fr/a.js:1:1' }, filename: 'https://www.vinted.fr/a.js' });
    ecoute.error({ error: { message: 'à nous', stack: 'at chrome-extension://nous/content.js:1:1' }, filename: 'chrome-extension://nous/content.js' });
    dit(envoyes.length === 1 && envoyes[0].message === 'à nous' && envoyes[0].ecran === 'vinted' && !('url' in envoyes[0]), '  le script de page ne confie que NOS erreurs, jamais l’adresse de la page', JSON.stringify(envoyes));
    const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
    const v = (app.match(/const EXT_ATTENDUE = '([\d.]+)'/) || [])[1];
    dit(/erreursjournal: '5\.799\.0'/.test(app) && man.version === v && /const CODE_VERSION = '5\.799\.0'/.test(bg), '  capacité `erreursjournal` (5.799.0) ; manifeste, CODE_VERSION et EXT_ATTENDUE d’accord', `${man.version} / ${v}`);
  });

  await essaie('J9', async () => {
    const tab = fs.readFileSync(path.join(R, 'src/composants/TableauProprietaire.jsx'), 'utf8');
    const er = fs.readFileSync(path.join(R, 'src/composants/ErreursRecentes.jsx'), 'utf8');
    dit(/<ErreursRecentes entetes=\{entetes\} fetcher=\{fetcher\}\/>/.test(tab) && /\/api\/compte\?mode=erreurs/.test(er), 'J9 · « Erreurs récentes » est rendue dans Administration (TableauProprietaire)');
    const cles = [...er.matchAll(/tr\('(er\.[\w.-]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')).concat(['er.source.app', 'er.source.extension-fond', 'er.source.extension-page']);
    const manque = [];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const d = (await import('file://' + path.join(R, 'src/i18n/langues', l, 'erreursRgpd.js'))).default;
      for (const k of cles) if (!d[k]) manque.push(l + ':' + k);
    }
    dit(cles.length > 10 && !manque.length, `  ses ${cles.length} textes existent en 5 langues`, manque.join(','));
    const sansTr = er.replace(/^\s*\/\/.*$/gm, '').match(/>\s*[A-ZÉ][a-zéèà]{3,}[^<{]*</g);
    dit(!sansTr, '  aucun texte français codé en dur dans l’écran', sansTr && sansTr.join(' | '));
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-journal-erreurs : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
