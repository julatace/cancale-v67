// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LA QUESTION À UNE SEMAINE (22 déc. 2026, lot finitions-22dec)
//         node scripts/audit-question-semaine.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Sept jours après l'inscription, UNE fois : « Qu'est-ce qui t'aide ? Qu'est-ce qui te gêne ? » (deux champs facultatifs) ;
// « Plus tard » = une seule relance, « Non merci » = jamais ; réponses côté serveur, lues dans l'Administration seulement.
// EXÉCUTE le vrai api/compte.js (fausse base) :
//   Q1 avant 7 jours : rien ; 7 jours : posée ; au propriétaire : jamais ; date d'inscription illisible : rien (pas su) ;
//   Q2 « Plus tard » une fois ⇒ 7 jours de silence, puis SANS « Plus tard » ; un 2e « Plus tard » est refusé ;
//   Q3 une réponse ⇒ plus jamais posée ; une 2e réponse est refusée (409) et n'écrase rien ;
//   Q4 « Non merci » ⇒ jamais ; une réponse vide n'est pas une réponse (400) ;
//   Q5 la ligne est celle de SA session (un owner glissé dans le corps ne décide rien), scellée ; une ligne forgée à la
//      main (sans sceau) ne compte pas et ne bloque pas la question ;
//   Q6 la liste et le compteur : propriétaire seul (403 sinon) ; ni identifiant ni e-mail dans la liste ;
//   Q7 l'app : la carte n'apparaît que sur « demander » ; l'Administration la lit ; textes en 5 langues.
// `--prouve` : chaque mutation (appliquée au fichier, puis remise) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_QS_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 240) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', P = '99999999-9999-4999-8999-999999999999';
const JOUR = 86400000;
const ilYa = (j) => new Date(Date.now() - j * JOUR).toISOString();
const JETONS = { 'aa.bb.A': { id: A, email: 'a@exemple.test', created_at: ilYa(8) }, 'aa.bb.B': { id: B, email: 'b@exemple.test', created_at: ilYa(3) }, 'aa.bb.P': { id: P, email: 'p@exemple.test', created_at: ilYa(90) } };

async function serveur() {
  let lignes;
  const reset = () => { lignes = new Map(); JETONS['aa.bb.A'].created_at = ilYa(8); JETONS['aa.bb.B'].created_at = ilYa(3); };
  const rep = (o, s = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url)), m = o.method || 'GET', h = o.headers || {};
    const qui = JETONS[String(h.Authorization || '').replace('Bearer ', '')];
    if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({}, 401);
    if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: false, proprietaire: qui.id === P, acces: true, lecture: true }) : rep({}, 401);
    if (u.includes('/rest/v1/vrm_reglages')) return rep(/cle=eq\.proprietaire/.test(u) ? [{ valeur: P }] : []);
    if (u.includes('/rest/v1/app_data')) {
      if (m === 'POST') { for (const l of JSON.parse(o.body)) lignes.set(l.owner + '|' + l.id, { owner: l.owner, id: l.id, data: l.data, updated_at: l.updated_at }); return rep('', 201); }
      const ow = (/owner=eq\.([^&]+)/.exec(u) || [])[1], id = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1];
      const l = [...lignes.values()].filter((x) => (!ow || x.owner === ow) && (!id || x.id === id));
      const plage = /^(\d+)-(\d+)$/.exec(String(h.Range || ''));
      return rep((plage ? l.slice(+plage[1], +plage[2] + 1) : l).map((x) => ({ owner: x.owner, data: x.data })));
    }
    if (u.includes('/rest/v1/')) return rep([]);
    return rep({}, 404);
  };
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc'; delete process.env.VRM_OWNER_UID;
  let compte;
  try { compte = (await import('file://' + path.join(R, 'api', 'compte.js'))).default; } catch (e) { dit(false, 'api/compte.js se charge', e.message); return; }
  const appel = async ({ method = 'GET', jeton = null, corps = null, vue = '' }) => {
    const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => {}; r.end = () => r;
    const buf = corps == null ? null : Buffer.from(JSON.stringify(corps));
    await compte({ method, query: { mode: 'question', ...(vue ? { vue } : {}) }, headers: jeton ? { authorization: 'Bearer ' + jeton } : {}, async *[Symbol.asyncIterator]() { if (buf) yield buf; } }, r);
    return r;
  };
  const ligneDe = (o) => lignes.get(o + '|question_semaine');
  // Faire « passer » le temps : la date de SA ligne (`plusTard`) recule — on refait le sceau en réécrivant par la règle.
  const Q = await import('file://' + path.join(R, 'api', '_lib', 'question-semaine.js'));
  const reculerPlusTard = async (o, jours) => { const l = ligneDe(o); const d = { ...l.data, plusTard: ilYa(jours), at: ilYa(jours) }; await Q.ecrireQuestion(o, d); };

  await essaie('Q1', async () => {
    reset();
    let r = await appel({ jeton: 'aa.bb.A' });
    dit(r.code === 200 && r.corps.demander === true && r.corps.plusTardPossible === true, 'Q1 inscrit depuis 8 jours : la question est posée (« Plus tard » possible)', JSON.stringify(r.corps));
    r = await appel({ jeton: 'aa.bb.B' });
    dit(r.code === 200 && r.corps.demander === false, 'Q1b inscrit depuis 3 jours : rien', JSON.stringify(r.corps));
    r = await appel({ jeton: 'aa.bb.P' });
    dit(r.code === 200 && r.corps.demander === false, 'Q1c le propriétaire : jamais', JSON.stringify(r.corps));
    JETONS['aa.bb.A'].created_at = '';
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.code === 200 && r.corps.demander === false, 'Q1d date d’inscription illisible : rien (pas su ≠ oui)', JSON.stringify(r.corps));
    r = await appel({});
    dit(r.code === 401, 'Q1e sans session : 401', r.code);
  });

  await essaie('Q2', async () => {
    reset();
    let r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'plus-tard' } });
    dit(r.code === 200 && ligneDe(A) && ligneDe(A).data.plusTard, 'Q2 « Plus tard » est rangé', JSON.stringify(r.corps));
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false, 'Q2b juste après « Plus tard » : silence', JSON.stringify(r.corps));
    await reculerPlusTard(A, 8);
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === true && r.corps.plusTardPossible === false, 'Q2c 7 jours après : reposée, SANS « Plus tard »', JSON.stringify(r.corps));
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'plus-tard' } });
    dit(r.code === 409, 'Q2d un 2e « Plus tard » est refusé (une seule relance)', r.code);
  });

  await essaie('Q3', async () => {
    reset();
    let r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'repondre', aide: 'Les bordereaux en un geste', gene: '', owner: B } });
    dit(r.code === 200 && ligneDe(A) && ligneDe(A).data.aide === 'Les bordereaux en un geste' && !ligneDe(B), 'Q3 la réponse va dans SA ligne (l’owner du corps ne décide rien)', JSON.stringify(r.corps));
    dit(!!(ligneDe(A) && /^[\w-]{32}$/.test(ligneDe(A).data.sceau || '')), 'Q3b la réponse est scellée');
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false, 'Q3c après la réponse : plus jamais posée', JSON.stringify(r.corps));
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'repondre', aide: 'autre', gene: 'autre' } });
    dit(r.code === 409 && ligneDe(A).data.aide === 'Les bordereaux en un geste', 'Q3d une 2e réponse est refusée et n’écrase rien', r.code);
  });

  await essaie('Q4', async () => {
    reset();
    let r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'repondre', aide: '   ', gene: '' } });
    dit(r.code === 400 && !ligneDe(A), 'Q4 une réponse vide n’est pas une réponse (400, rien écrit)', r.code);
    r = await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'non-merci' } });
    dit(r.code === 200 && ligneDe(A) && ligneDe(A).data.refus, 'Q4b « Non merci » est rangé');
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false, 'Q4c après « Non merci » : jamais', JSON.stringify(r.corps));
    await Q.ecrireQuestion(A, { ...ligneDe(A).data, at: ilYa(60) });
    r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === false, 'Q4d « Non merci » vaut toujours, même des semaines après', JSON.stringify(r.corps));
  });

  await essaie('Q5', async () => {
    reset();
    lignes.set(A + '|question_semaine', { owner: A, id: 'question_semaine', data: { refus: ilYa(1), at: ilYa(1), aide: 'forgée' } });
    let r = await appel({ jeton: 'aa.bb.A' });
    dit(r.corps.demander === true, 'Q5 une ligne forgée (sans sceau) ne bloque pas la question', JSON.stringify(r.corps));
    lignes.set(B + '|question_semaine', { owner: B, id: 'question_semaine', data: { repondu: ilYa(1), at: ilYa(1), aide: 'forgée' } });
    r = await appel({ jeton: 'aa.bb.P', vue: 'tous' });
    dit(r.code === 200 && r.corps.compteur && r.corps.compteur.reponses === 0, 'Q5b une ligne forgée n’est ni listée ni comptée', JSON.stringify(r.corps));
  });

  await essaie('Q6', async () => {
    reset();
    await appel({ method: 'POST', jeton: 'aa.bb.A', corps: { action: 'repondre', aide: 'Le scanner', gene: 'Trop de réglages' } });
    let r = await appel({ jeton: 'aa.bb.A', vue: 'tous' });
    dit(r.code === 403, 'Q6 la liste : 403 à un vendeur', r.code);
    r = await appel({ jeton: 'aa.bb.P', vue: 'tous' });
    const c = r.corps && r.corps.compteur;
    dit(r.code === 200 && c && c.reponses === 1 && c.aide === 1 && c.gene === 1, 'Q6b le propriétaire : le compteur', JSON.stringify(r.corps));
    const brut = JSON.stringify(r.corps || {});
    dit(Array.isArray(r.corps.reponses) && r.corps.reponses.length === 1 && !brut.includes(A) && !brut.includes('@'), 'Q6c la liste : les textes, ni identifiant ni e-mail', brut);
  });
}

async function app() {
  const J = lire('src/questionSemaine/QuestionSemaine.jsx'), App = lire('src/App.jsx'), C = lire('src/ecrans/Comptabilite.jsx'), TP = lire('src/composants/TableauProprietaire.jsx');
  dit(/if \(!etat \|\| etat\.demander !== true\) return null;/.test(J), 'Q7 la carte n’apparaît que si le serveur dit « demander » (pas su ⇒ rien)');
  dit(/<QuestionSemaineApp\/>/.test(C) && /function QuestionSemaineApp\(\) \{\s*if \(exempleActif\(\) \|\| !\(AUTH\.user && AUTH\.user\.id\)\) return null;/.test(App), 'Q7b Aujourd’hui : la carte, jamais dans l’exemple');
  // (22 déc.) La maquette v4 d'Aujourd'hui (téléphone ET ordinateur avec un compte) ne rend PAS `bas` : la carte passe par SA prop.
  { const Au = lire('src/natif/ecrans/Aujourdhui.jsx').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
    dit(/question=\{!baseKO \? <QuestionSemaineApp\/> : null\}/.test(C) && /\{pret && question \? question : null\}/.test(Au), 'Q7c la carte est rendue par la maquette v4 (prop `question`), pas dans `bas` que la v4 ne rend pas'); }
  dit(/<QuestionSemaineProprio enTete=\{entetes\}\/>/.test(TP), 'Q7c l’Administration lit les réponses (et nulle part ailleurs)');
  const ailleurs = ['src/ecrans/Reglages.jsx', 'src/App.jsx', 'src/ecrans/Comptabilite.jsx'].filter((f) => /QuestionSemaineProprio/.test(lire(f)));
  dit(!ailleurs.length, 'Q7d la liste n’est montée que dans l’Administration', ailleurs.join(', '));
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/finitions22.js`);
    const manque = [...J.matchAll(/tr\('(qs\.[a-zA-Z0-9.]+)'/g), ...TP.matchAll(/tr\('(qs\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !t.includes(`"${k}"`));
    dit(!manque.length && /ecran_finitions22/.test(lire(`src/i18n/langues/${l}.js`)), `Q7e textes ${l}`, manque.join(', '));
  }
}

const MUT = [
  ['question dès le 1er jour', 'api/_lib/question-semaine.js', 'export const JOURS_AVANT_QUESTION = 7;', 'export const JOURS_AVANT_QUESTION = 0;'],
  ['deux « Plus tard »', 'api/_lib/question-semaine.js', "? { demander: true, plusTardPossible: false, raison: null } : non('plus-tard');", "? { demander: true, plusTardPossible: true, raison: null } : non('plus-tard');"],
  ['« Plus tard » non vérifié', 'api/_lib/question-semaine.js', "    if (!etat.plusTardPossible) return { erreur: 409, raison: 'plus-tard-deja' };\n", ''],
  ['réponse réécrite', 'api/_lib/question-semaine.js', "  if (!etat || !etat.demander) return { erreur: 409, raison: (etat && etat.raison) || 'pas-maintenant' };\n", ''],
  ['répondu oublié', 'api/_lib/question-semaine.js', 'export const estClose = (d) => !!(d && (d.repondu || d.refus));', 'export const estClose = (d) => !!(d && d.refus);'],
  ['non merci oublié', 'api/_lib/question-semaine.js', 'export const estClose = (d) => !!(d && (d.repondu || d.refus));', 'export const estClose = (d) => !!(d && d.repondu);'],
  ['sceau ignoré', 'api/_lib/question-semaine.js', '    return d && sceauValable(owner, d, service) ? d : null;', '    return d || null;'],
  ['liste ouverte à tous', 'api/compte.js', "    if (!estProprio) return repondre(res, 403, { ok: false, raison: 'proprietaire' });\n    const toutes", '    const toutes'],
  ['propriétaire questionné', 'api/_lib/question-semaine.js', "  if (proprietaire !== false) return non('proprietaire');\n", ''],
  ['pas su vaut oui', 'api/_lib/question-semaine.js', "  if (!Number.isFinite(inscritMs) || inscritMs <= 0 || inscritMs > maintenant + JOUR) return non('pas-su');\n", ''],
  ['réponse vide acceptée', 'api/_lib/question-semaine.js', '  if (!aide && !gene) return null;\n', ''],
  ['carte sans décision du serveur', 'src/questionSemaine/QuestionSemaine.jsx', '  if (!etat || etat.demander !== true) return null;', '  if (!etat) return null;'],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, t.replace(a, b));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_QS_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  console.log('── Le serveur (api/compte.js exécuté)'); await serveur();
  console.log('── L’app'); await essaie('app', app);
  console.log(ko ? `❌ audit-question-semaine : ${ok} verts, ${ko} rouge(s)` : `✅ audit-question-semaine : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
