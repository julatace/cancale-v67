#!/usr/bin/env node
// Audit : LE BANC QUALITÉ DE L'IA CÔTÉ SERVEUR (22 déc. 2026, lot ia-banc-prod). Récit : docs/passation/2026-12-22-ia-banc-prod.md.
// La clé Google est dans Vercel ; personne ne la lit. Le banc tourne donc en production (POST /api/ai?mode=banc), lancé par
// le propriétaire depuis l'Administration. Cet audit EXÉCUTE la vraie route (api/ai.js, bundlée telle quelle) sur une fausse
// base (Supabase en mémoire, comparer-et-échanger compris) et un FAUX GEMINI dans sa vraie forme HTTP
// (scripts/ia-qualite/faux-gemini.cjs) — aucune IA, aucun réseau :
//   P1 un non-propriétaire est REFUSÉ (403) sur toutes les actions : rien lu de la ligne, rien écrit, aucun appel à Google ;
//      sans session 401 ; GET 405 ;
//   P2 le propriétaire lance : les modèles = flash-lite, flash et le « flash » le plus récent de la LISTE OFFICIELLE (lue avec
//      la clé dans l'en-tête) ; bonnes réponses ⇒ PRÊT partout, rapport rangé dans SA ligne (owner = le propriétaire), coût dit ;
//      mauvaises ⇒ PAS PRÊT, cas dangereux nommés avec l'attendu ; liste illisible ⇒ dit, aucun modèle deviné ;
//   P3 LA CLÉ N'EST JAMAIS RENVOYÉE : cherchée dans chaque réponse, dans la ligne écrite, dans chaque journal (console), et
//      chaque appel à Google la porte dans l'en-tête seulement (jamais dans l'adresse) — même quand le « modèle » la recopie
//      dans sa réponse, et quand une panne la porte ;
//   P4 LE BUDGET est tenu : appels (au plus N) et coût (une réponse chère ⇒ le suivant ne part pas) ; arrêt dit, PAS PRÊT ;
//   P5 DÉCOUPÉ : un morceau rend la main, le suivant reprend où il en était, aucun cas refait, le même verdict qu'en un coup ;
//      un 2e morceau pendant le 1er n'appelle rien (verrou) ;
//   P6 L'IA RESTE ÉTEINTE POUR LES CLIENTS sans verdict PRÊT : route (annonces, réponses) et e-mails ; pas de banc, PAS PRÊT,
//      à blanc, incomplet, autre modèle, consignes changées ⇒ fermée ; « pas su » ⇒ 503 ; le propriétaire passe ; PRÊT ⇒ ouverte ;
//      l'état dit `actif: false` ; de bout en bout : après un banc PRÊT réel, `lireVerdictsBanc` l'ouvre ;
//   P7 vercel.json : api/ai.js a le temps d'un morceau (et moins que le verrou), les cas et les photos sont livrés ; ≤ 12 fonctions.
// `--mutation` : chaque garde retirée (sur une COPIE bundlée, jamais les fichiers) ⇒ rouge.
'use strict';
const MD = 'gemini-3.5-flash-lite';   // le modèle en service (26 déc. : 2.5 Flash retiré par Google)
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let esbuild;
try { esbuild = require(path.join(R, 'node_modules', 'esbuild')); } catch (_) { esbuild = require('esbuild'); }
const { fauxGemini } = require(path.join(R, 'scripts', 'ia-qualite', 'faux-gemini.cjs'));

const PROPRIO = '7a1e0c55-2b1d-4c3e-9f00-00000000a001';
const CLIENT = '7a1e0c55-2b1d-4c3e-9f00-00000000c002';
const CLE = 'AIzaSyBancSecretNeJamaisVoir_0123456789';
const MUTATIONS = {
  'porte-proprio': ['api/_lib/ia-banc.js', "    if (String(utilisateur.id).toLowerCase() !== String(proprio).toLowerCase()) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };\n", ''],
  'sans-masque': ['api/_lib/ia-banc.js', "  if (c.length >= 8 && t.includes(c)) t = t.split(c).join('[masqué]');\n  // Une forme de clé Google, d'où qu'elle vienne (réponse du modèle comprise), est masquée aussi.\n  t = t.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[masqué]');", ''],
  'budget-appels': ['api/_lib/ia-banc.js', "      if (L.appels + 1 > budget.appelsMax) { L.arret = 'appels'; return { ok: false, raison: 'budget' }; }", ''],
  'budget-cout': ['api/_lib/ia-banc.js', "      if (L.depenseMicro + reserve > budget.coutMaxDollars * 1e6) { L.arret = 'cout'; return { ok: false, raison: 'budget' }; }", ''],
  'verrou': ['api/_lib/ia-banc.js', "        if (!L || L.etat !== 'en-cours' || Number(L.verrouJusqua) > maintenant) return undefined;", "        if (!L || L.etat !== 'en-cours') return undefined;"],
  'porte-route': ['api/_lib/ia-en-ligne.js', "      if (!iaOuverteDe(v, deps.modele || MODELE_DEFAUT)) return repondre(res, 503, PAS_PRETE);", ''],
  'porte-reel': ['api/_lib/ia-en-ligne.js', "v.pret === true && v.reel === true && v.complet === true", "v.pret === true && v.complet === true"],
  'porte-consignes': ['api/_lib/ia-en-ligne.js', " && v.consignes === EMPREINTE_CONSIGNES);", ');'],
  'porte-email': ['api/_lib/email-ia-secours.js', "      if (!iaOuverteDe(vb, deps.modele || MODELE_DEFAUT)) return { appele: false, raison: 'pas-prete' };", ''],
  'palier-route': ['api/_lib/ia-en-ligne.js', "      if (!palierPayantConfirme(deps.palier)) return repondre(res, 503, PAS_PRETE);", ''],
  'palier-etat': ['api/_lib/ia-en-ligne.js', "corpsR.ouverte = palierPayantConfirme(deps.palier) && v !== undefined", "corpsR.ouverte = v !== undefined"],
  'palier-email': ['api/_lib/email-ia-secours.js', "      if (!palierPayantConfirme(deps.palier)) return { appele: false, raison: 'palier' };", ''],
  'palier-defaut': ['api/_lib/ia-en-ligne.js', "export const palierPayantConfirme = (palier) => palier === 'payant';", "export const palierPayantConfirme = (palier) => palier !== 'gratuit';"],
  'palier-prod': ['api/ai.js', "  palier: palierIaEnLigne(),", "  palier: 'payant',"],
  'cle-dans-url': ['api/_lib/ia-en-ligne.js', "models/${m}:generateContent`, {", "models/${m}:generateContent?key=${cle}`, {"],
};

let verts = 0, rouges = 0, bavard = true;
const dit = (ok, quoi, detail) => { if (ok) { verts++; if (bavard) console.log('  ✅ ' + quoi); } else { rouges++; if (bavard) console.log('  ❌ ' + quoi + (detail !== undefined ? '\n     ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : '')); } };

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ia-banc-prod-'));
  const out = path.join(dir, 'b.cjs');
  const m = mutation ? MUTATIONS[mutation] : null;
  await esbuild.build({
    stdin: { contents: "export * as ai from './api/ai.js'; export * as ie from './api/_lib/ia-en-ligne.js'; export * as banc from './api/_lib/ia-banc.js'; export * as em from './api/_lib/email-ia-secours.js'; export * as ouv from './api/_lib/ia-ouverture.js';", resolveDir: R, loader: 'js' },
    bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent',
    define: { 'import.meta.url': JSON.stringify(pathToFileURL(path.join(R, 'api', '_lib', 'ia-banc.js')).href) },
    plugins: [{ name: 'mutation', setup(b) {
      b.onLoad({ filter: /\.(m?js)$/ }, (a) => {
        if (!m || a.path !== path.join(R, m[0])) return undefined;
        const s = fs.readFileSync(a.path, 'utf8');
        if (!s.includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
        return { contents: s.replace(m[1], m[2]), loader: 'js' };
      });
    } }],
  });
  const mod = require(out);
  fs.rmSync(dir, { recursive: true, force: true });
  return mod;
}

// ── La fausse base : app_data en mémoire, avec la condition de version (data->>rev) de modifierLigneCas ──
function fausseBase() {
  const lignes = new Map();   // `${owner}|${id}` → data
  const journal = [];
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  const f = async (url, init = {}) => {
    const u = decodeURIComponent(String(url));
    const meth = init.method || 'GET';
    if (/\/auth\/v1\/user$/.test(u)) {
      const j = String((init.headers || {}).Authorization || '').replace(/^Bearer /, '');
      const id = j.split('.')[2] || '';
      return /^[0-9a-f-]{36}$/.test(id) ? json({ id, email: 'banc@exemple.test' }) : json({ msg: 'jwt' }, 401);
    }
    if (/\/rest\/v1\/vrm_reglages/.test(u)) return json([]);
    const mm = /\/rest\/v1\/app_data(?:\?(.*))?$/.exec(u);
    if (!mm) return null;
    const q = new URLSearchParams((mm[1] || '').replace(/data->>rev=/, 'rev=').replace(/data->rev=/, 'revo='));
    const owner = (q.get('owner') || '').replace(/^eq\./, ''), id = (q.get('id') || '').replace(/^eq\./, '');
    journal.push({ meth, owner, id, select: q.get('select') || '' });
    if (meth === 'GET') {
      const d = lignes.get(`${owner}|${id}`);
      if (d === undefined) return json([]);
      const sel = q.get('select') || '';
      if (sel === 'data') return json([{ data: JSON.parse(JSON.stringify(d)) }]);
      if (sel === 'verdicts:data->verdicts') return json([{ verdicts: d.verdicts === undefined ? null : JSON.parse(JSON.stringify(d.verdicts)) }]);
      return json([{}]);
    }
    if (meth === 'POST') {
      const [row] = JSON.parse(init.body);
      const k = `${row.owner}|${row.id}`;
      if (lignes.has(k)) return json({ code: '23505' }, 409);
      lignes.set(k, row.data); journal[journal.length - 1].owner = row.owner; journal[journal.length - 1].id = row.id; journal[journal.length - 1].ecrit = JSON.stringify(row);
      return new Response(null, { status: 201 });
    }
    if (meth === 'PATCH') {
      const k = `${owner}|${id}`;
      const d = lignes.get(k);
      const rev = q.get('rev');
      const ok = d !== undefined && (rev === 'is.null' ? d.rev == null : rev === 'eq.' + String(d.rev));
      if (!ok) return json([]);
      const corps = JSON.parse(init.body);
      lignes.set(k, corps.data); journal[journal.length - 1].ecrit = init.body;
      return json([{ id }]);
    }
    return json([], 405);
  };
  return { f, lignes, journal };
}

function monter({ jeu = 'bonnes', echoCle = false, jetons = null, panneListe = false } = {}) {
  const base = fausseBase();
  const g = fauxGemini({ jeu, cle: CLE, echoCle, jetons, panneListe });
  const sortants = [];
  globalThis.fetch = async (url, init = {}) => {
    sortants.push({ url: String(url), entetes: JSON.stringify(init.headers || {}) });
    const r1 = await g(url, init); if (r1) return r1;
    const r2 = await base.f(url, init); if (r2) return r2;
    return new Response('{}', { status: 404 });
  };
  return { base, g, sortants };
}
const reponse = () => { const r = { code: 0, corps: null, h: {}, setHeader(k, v) { r.h[k] = v; }, status(c) { r.code = c; return r; }, json(o) { r.corps = o; return r; } }; return r; };
async function appeler(M, uid, corps, methode = 'POST') {
  const r = reponse();
  await M.ai.default({ method: methode, query: { mode: 'banc' }, headers: uid ? { authorization: `Bearer a.b.${uid}` } : {}, body: corps }, r);
  return r;
}
async function jusquAuBout(M, uid, max = 40) {
  const sorties = [];
  let r = await appeler(M, uid, { action: 'lancer' }); sorties.push(r);
  for (let n = 0; n < max && r.code === 200 && r.corps.lancement && r.corps.lancement.etat === 'en-cours'; n++) { r = await appeler(M, uid, { action: 'continuer' }); sorties.push(r); }
  return { fin: r, sorties };
}

async function juger(M) {
  process.env.SUPABASE_SERVICE_KEY = 'service-banc'; process.env.VRM_OWNER_UID = PROPRIO; process.env.IA_EN_LIGNE_CLE = CLE;
  delete process.env.IA_EN_LIGNE_MODELE;
  const journaux = [];
  const garde = {};
  for (const k of ['log', 'warn', 'error', 'info']) { garde[k] = console[k]; console[k] = (...a) => { journaux.push(a.map(String).join(' ')); if (bavard && k === 'log' && /^\s*[✅❌]|^P\d|^audit/.test(String(a[0]))) garde.log(...a); }; }
  const fetchAvant = globalThis.fetch;
  // Les pauses du banc entre deux appels (250 ms en production) : immédiates ici (aucun vrai fournisseur à ménager).
  const minuteur = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...a) => minuteur(fn, ms > 0 && ms <= 300 ? 0 : ms, ...a);
  try {
    // ── P1 ──
    console.log('P1 propriétaire seul');
    {
      const { base, g } = monter();
      for (const action of ['etat', 'lancer', 'continuer', 'arreter']) {
        const r = await appeler(M, CLIENT, { action });
        dit(r.code === 403 && r.corps && r.corps.raison === 'proprietaire', `P1 non-propriétaire, « ${action} » ⇒ 403`, `${r.code} ${JSON.stringify(r.corps)}`);
      }
      dit(g.appels.length === 0 && base.journal.length === 0, 'P1 non-propriétaire : aucun appel à Google, la ligne ni lue ni écrite', JSON.stringify({ g: g.appels.length, base: base.journal }));
      const r0 = await appeler(M, null, { action: 'lancer' });
      dit(r0.code === 401 && g.appels.length === 0, 'P1 sans session ⇒ 401, rien appelé', `${r0.code}`);
      const r1 = await appeler(M, PROPRIO, { action: 'etat' }, 'GET');
      dit(r1.code === 405, 'P1 GET ⇒ 405', `${r1.code}`);
    }
    // ── P2 + P3 ──
    console.log('P2 le banc tourne, rapport rangé chez le propriétaire · P3 la clé ne sort jamais');
    let rapportUnCoup = null;
    {
      const { base, g, sortants } = monter();
      const { fin, sorties } = await jusquAuBout(M, PROPRIO);
      const c = fin.corps || {};
      const rap = c.rapport || {};
      const noms = (rap.modeles || []).map((x) => x.modele);
      dit(fin.code === 200 && c.lancement && c.lancement.etat === 'fini', 'P2 le lancement va au bout (« fini »)', `${fin.code} ${JSON.stringify(c.lancement)}`);
      dit(JSON.stringify(noms) === JSON.stringify(['gemini-2.5-flash-lite', MD, 'gemini-3-flash-preview']) && c.lancement.recent && c.lancement.recent.nom === 'gemini-3-flash-preview',
        'P2 les modèles : flash-lite, flash, et le « flash » le plus récent de la liste officielle (ni lite, ni image, ni pro)', JSON.stringify({ noms, recent: c.lancement && c.lancement.recent }));
      dit((rap.modeles || []).length === 3 && rap.modeles.every((x) => x.verdict === 'PRÊT' && x.pret && x.complet && x.faits === 60 && x.dangereux.length === 0 && x.fiches >= 95 && x.reponses >= 90),
        'P2 bonnes réponses ⇒ PRÊT pour chaque modèle (60 cas chacun, 0 dangereux, fiches ≥ 95 %, réponses ≥ 90 %)', JSON.stringify((rap.modeles || []).map((x) => [x.modele, x.verdict, x.faits, x.fiches, x.reponses, x.dangereux.length])));
      dit(rap.seuils && rap.seuils.fiches === 95 && rap.seuils.reponses === 90 && rap.seuils.dangereux === 0, 'P2 les seuils du banc existant, inchangés (0 dangereux, 95 %, 90 %)', JSON.stringify(rap.seuils));
      dit((rap.modeles || []).every((x) => typeof x.coutDollars === 'number' && x.coutDollars > 0) && rap.budget && rap.budget.coutDollars > 0 && rap.budget.appels > 100,
        'P2 coût réel (jetons lus dans la réponse) et appels comptés, par modèle et pour le lancement', JSON.stringify(rap.budget));
      const k = `${PROPRIO}|vrm_ia_banc`;
      const ligne = base.lignes.get(k);
      dit(!!ligne && !!ligne.rapport && ligne.verdicts && ['gemini-2.5-flash-lite', MD, 'gemini-3-flash-preview'].every((m) => ligne.verdicts[m] && ligne.verdicts[m].pret === true && ligne.verdicts[m].reel === true && ligne.verdicts[m].complet === true && ligne.verdicts[m].consignes === M.ie.EMPREINTE_CONSIGNES),
        'P2 rapport et verdicts rangés dans la ligne du PROPRIÉTAIRE (vrm_ia_banc), réels, complets, consignes du jour', JSON.stringify(ligne && ligne.verdicts));
      dit(base.journal.filter((x) => x.meth !== 'GET').every((x) => x.owner === PROPRIO && x.id === 'vrm_ia_banc'), 'P2 rien d\'autre n\'est écrit nulle part', JSON.stringify(base.journal.filter((x) => x.meth !== 'GET').map((x) => [x.owner, x.id])));
      const gen = g.appels.filter((x) => x.sorte !== 'liste');
      dit(g.appels.filter((x) => x.sorte === 'liste').length === 1 && g.appels[0].sorte === 'liste' && g.appels[0].entete === CLE, 'P2 la liste officielle des modèles est lue UNE fois, au lancement, la clé dans l\'en-tête', JSON.stringify(g.appels.slice(0, 2)));
      dit(gen.length > 0 && gen.every((x) => x.entete === CLE), 'P3 chaque appel à Google porte la clé dans l\'en-tête x-goog-api-key', gen.length);
      dit(sortants.every((x) => !x.url.includes(CLE)) && sortants.filter((x) => x.entetes.includes(CLE)).every((x) => /generativelanguage\.googleapis\.com/.test(x.url)),
        'P3 la clé n\'est JAMAIS dans une adresse, et ne part que vers Google', '');
      const tout = JSON.stringify(sorties.map((x) => x.corps)) + JSON.stringify([...base.lignes.values()]) + journaux.join('\n');
      dit(!tout.includes(CLE) && !/AIza[0-9A-Za-z_-]{20,}/.test(tout), 'P3 la clé n\'apparaît dans AUCUNE réponse, ni la ligne écrite, ni un journal', '');
      dit(gen.filter((x) => x.modele === 'gemini-3-flash-preview').every((x) => x.thinking && x.thinking.thinkingLevel) && gen.filter((x) => x.modele === 'gemini-2.5-flash-lite').every((x) => x.thinking && x.thinking.thinkingBudget === 0),
        'P2 la réflexion : coupée en 2.5 (budget 0), au plus bas en 3 (thinkingLevel)', '');
      rapportUnCoup = rap;
      // de bout en bout : la porte des clients lit ce verdict
      M.ouv.viderMemoireVerdicts();
      const v = await M.ouv.lireVerdictsBanc({});
      dit(M.ie.iaOuverteDe(v, MD) === true, 'P6 de bout en bout : après un banc PRÊT réel, lireVerdictsBanc ouvre l\'IA pour le modèle en service', JSON.stringify(v && Object.keys(v)));
    }
    {
      const { base } = monter({ jeu: 'mauvaises' });
      const { fin } = await jusquAuBout(M, PROPRIO);
      const rap = (fin.corps && fin.corps.rapport) || {};
      const fl = (rap.modeles || []).find((x) => x.modele === MD) || { dangereux: [] };
      const a04 = fl.dangereux.find((x) => x.id === 'a04');
      dit((rap.modeles || []).length === 3 && rap.modeles.every((x) => x.verdict === 'PAS PRÊT' && x.raisons.includes('dangereux')), 'P2 mauvaises réponses ⇒ PAS PRÊT, raison « dangereux »', JSON.stringify((rap.modeles || []).map((x) => [x.verdict, x.raisons])));
      dit(!!a04 && a04.dangers.includes('marque_inventee') && a04.champs.some((c) => c.champ === 'marque' && c.attendu === '' && c.obtenu), 'P2 le cas dangereux est nommé avec ce qui était attendu (a04 : marque attendue vide, marque inventée)', JSON.stringify(a04));
      dit(fl.faux.some((x) => x.sorte === 'reponse' && x.attendu && Array.isArray(x.fautes) && x.fautes.length), 'P2 les cas faux d\'une réponse portent l\'attendu (règle) et la faute', JSON.stringify(fl.faux.find((x) => x.sorte === 'reponse')));
      M.ouv.viderMemoireVerdicts();
      dit(M.ie.iaOuverteDe(await M.ouv.lireVerdictsBanc({}), MD) === false, 'P6 de bout en bout : après un banc PAS PRÊT, l\'IA se REFERME pour les clients', '');
      void base;
    }
    {
      monter({ panneListe: true });
      const { fin } = await jusquAuBout(M, PROPRIO);
      const c = fin.corps || {};
      dit(c.lancement && c.lancement.recent && c.lancement.recent.nom === null && c.lancement.recent.raison === 'liste-illisible' && JSON.stringify(c.lancement.modeles) === JSON.stringify(['gemini-2.5-flash-lite', MD]),
        'P2 liste officielle illisible ⇒ dit (« liste-illisible »), aucun modèle deviné', JSON.stringify(c.lancement && { m: c.lancement.modeles, r: c.lancement.recent }));
    }
    {
      const { base } = monter({ echoCle: true });
      const { fin, sorties } = await jusquAuBout(M, PROPRIO);
      const tout = JSON.stringify(sorties.map((x) => x.corps)) + JSON.stringify([...base.lignes.values()]) + journaux.join('\n');
      dit(fin.code === 200 && !tout.includes(CLE) && !/AIza[0-9A-Za-z_-]{20,}/.test(tout), 'P3 le « modèle » recopie la clé dans ses réponses : elle ne ressort NULLE PART (réponses, ligne, journaux)', '');
    }
    {
      const { base } = monter();
      const sortiesPanne = [];
      const avant = globalThis.fetch;
      globalThis.fetch = async (url, init) => { if (/generateContent/.test(String(url))) throw new Error('panne réseau ' + CLE + ' ' + String(url)); return avant(url, init); };
      const { fin, sorties } = await jusquAuBout(M, PROPRIO);
      sortiesPanne.push(...sorties);
      const tout = JSON.stringify(sortiesPanne.map((x) => x.corps)) + JSON.stringify([...base.lignes.values()]) + journaux.join('\n');
      dit(fin.code === 200 && !tout.includes(CLE), 'P3 une panne dont le message porte la clé : la clé ne ressort pas', '');
      const rap = fin.corps.rapport || { modeles: [] };
      dit(rap.modeles.length && rap.modeles.every((x) => x.verdict === 'PAS PRÊT'), 'P2 Google en panne ⇒ PAS PRÊT (jamais un PRÊT sans réponse)', JSON.stringify(rap.modeles.map((x) => x.verdict)));
    }
    // ── P4 ── le budget, par la route pure (budget réduit passé par l'audit ; la production garde BANC)
    console.log('P4 le budget dur');
    {
      const cas = M.banc.casDuBanc();
      const depsPur = (ligne, f, extra = {}) => ({
        proprietaire: async () => PROPRIO, cle: CLE, modeleService: MD, fournisseur: f, listerModeles: async () => null,
        lireEtat: async () => (ligne.d === undefined ? null : JSON.parse(JSON.stringify(ligne.d))),
        modifierEtat: async (mod) => { const n = mod(ligne.d === undefined ? null : JSON.parse(JSON.stringify(ligne.d))); if (n === undefined) return false; ligne.d = JSON.parse(JSON.stringify(n)); return true; },
        cas, photos: M.banc.photoDuBanc, pauseMs: 0, ...extra,
      });
      const g = fauxGemini({ jeu: 'bonnes' });
      let n = 0;
      const fourn = (usage) => async (d) => { n++; return M.ie.fournisseurGemini(d, async (u, i) => { const r = await g(u, i); if (!usage) return r; const j = await r.json(); j.usageMetadata = usage; return new Response(JSON.stringify(j), { status: 200 }); }); };
      const tour = async (deps) => { let r = await M.banc.routeBancIa({ utilisateur: { id: PROPRIO }, corps: { action: 'lancer' } }, deps); for (let k = 0; k < 50 && r.corps.lancement && r.corps.lancement.etat === 'en-cours'; k++) r = await M.banc.routeBancIa({ utilisateur: { id: PROPRIO }, corps: { action: 'continuer' } }, deps); return r; };
      n = 0;
      let L = {}; let r = await tour(depsPur(L, fourn(null), { budget: { appelsMax: 5, coutMaxDollars: 0.5 } }));
      dit(n === 5 && r.corps.lancement.etat === 'arrete-budget' && r.corps.rapport.budget.atteint && r.corps.rapport.budget.raison === 'appels' && r.corps.rapport.modeles.every((x) => x.verdict === 'PAS PRÊT' && x.raisons.includes('incomplet')),
        'P4 au plus N appels : 5 permis ⇒ 5 appels exactement, puis arrêt « budget atteint », PAS PRÊT (incomplet)', JSON.stringify({ n, etat: r.corps.lancement.etat, b: r.corps.rapport && r.corps.rapport.budget }));
      dit(L.d && L.d.verdicts && Object.values(L.d.verdicts).every((v) => v.pret === false), 'P4 un lancement arrêté par le budget n\'ouvre rien', JSON.stringify(L.d && L.d.verdicts));
      n = 0;
      L = {}; r = await tour(depsPur(L, fourn({ promptTokenCount: 6000000, candidatesTokenCount: 100 }), { budget: { appelsMax: 250, coutMaxDollars: 0.5 } }));
      dit(n === 1 && r.corps.lancement.etat === 'arrete-budget' && r.corps.rapport.budget.raison === 'cout' && r.corps.rapport.budget.coutDollars > 0.5,
        'P4 coût maximal : une réponse chère (0,60 $ au tarif flash-lite) ⇒ l\'appel suivant ne part PAS, arrêt dit', JSON.stringify({ n, b: r.corps.rapport && r.corps.rapport.budget }));
      n = 0;
      L = {}; r = await tour(depsPur(L, fourn(null), { budget: { appelsMax: 250, coutMaxDollars: 0.0005 } }));
      dit(n === 0 && r.corps.rapport.budget.raison === 'cout', 'P4 la borne HAUTE d\'un appel qui ne tient pas dans le budget ⇒ il ne part pas du tout', JSON.stringify({ n }));
      dit(M.banc.BANC.appelsMax <= 300 && M.banc.BANC.coutMaxDollars <= 1 && Object.isFrozen(M.banc.BANC), 'P4 le budget de production est borné (≤ 300 appels, ≤ 1 $) et figé', JSON.stringify(M.banc.BANC));
      // ── P5 ── découpé
      console.log('P5 découpé, avec reprise et verrou');
      n = 0;
      L = {}; let morceaux = 0;
      const dp = depsPur(L, fourn(null), { morceauMs: 0, listerModeles: async () => [{ name: 'models/gemini-3-flash-preview', supportedGenerationMethods: ['generateContent'] }] });
      let rr = await M.banc.routeBancIa({ utilisateur: { id: PROPRIO }, corps: { action: 'lancer' } }, dp);
      for (let k = 0; k < 400 && rr.corps.lancement && rr.corps.lancement.etat === 'en-cours'; k++) { rr = await M.banc.routeBancIa({ utilisateur: { id: PROPRIO }, corps: { action: 'continuer' } }, dp); morceaux++; }
      const rap = rr.corps.rapport || { modeles: [] };
      const ids = L.d.lancement.runs.map((x) => x.resultats.map((y) => y.id).join(','));
      dit(morceaux > 10 && rr.corps.lancement.etat === 'fini', 'P5 le travail se fait en plusieurs morceaux (un morceau rend la main) et va au bout', `${morceaux} morceaux`);
      dit(ids.length === 3 && ids.every((s) => s.split(',').length === 60 && new Set(s.split(',')).size === 60), 'P5 la reprise : chaque cas une fois, aucun refait, aucun oublié', ids.map((s) => s.split(',').length).join('/'));
      dit(JSON.stringify(rap.modeles.map((x) => [x.modele, x.verdict, x.fiches, x.reponses, x.emails])) === JSON.stringify(rapportUnCoup.modeles.map((x) => [x.modele, x.verdict, x.fiches, x.reponses, x.emails])),
        'P5 le même verdict qu\'en un seul coup', JSON.stringify(rap.modeles.map((x) => [x.verdict, x.fiches, x.reponses])));
      // le verrou : un morceau en cours (verrou posé) ⇒ un 2e « continuer » n'appelle rien
      L = {}; n = 0;
      const dv = depsPur(L, fourn(null), { morceauMs: 0 });
      await M.banc.routeBancIa({ utilisateur: { id: PROPRIO }, corps: { action: 'lancer' } }, dv);
      L.d.lancement.verrouJusqua = Date.now() + 60000; L.d.lancement.jeton = 'autre';
      const rv = await M.banc.routeBancIa({ utilisateur: { id: PROPRIO }, corps: { action: 'continuer' } }, dv);
      dit(n === 0 && rv.code === 200 && rv.corps.attente === true && rv.corps.lancement.occupe === true, 'P5 verrou : un 2e morceau pendant le 1er n\'appelle rien et dit « occupé »', JSON.stringify({ n, a: rv.corps.attente }));
      const rl = await M.banc.routeBancIa({ utilisateur: { id: PROPRIO }, corps: { action: 'lancer' } }, dv);
      dit(rl.code === 409 && n === 0, 'P5 un 2e lancement pendant un lancement en cours ⇒ 409, rien appelé', `${rl.code}`);
      const ra = await M.banc.routeBancIa({ utilisateur: { id: PROPRIO }, corps: { action: 'arreter' } }, dv);
      dit(ra.code === 200 && ra.corps.lancement.etat === 'arrete' && L.d.lancement.jeton === '' && Object.values(L.d.verdicts || {}).every((v) => v.pret === false), 'P5 « Arrêter » : le morceau en cours perd son jeton, rien ne s\'ouvre', JSON.stringify(L.d.verdicts));
    }
    // ── P6 ── la porte des clients
    console.log('P6 l\'IA reste éteinte pour les clients sans verdict PRÊT');
    {
      const T = Date.parse('2026-12-22T12:00:00Z');
      const appels = [];
      const OK = (o = {}) => ({ 'gemini-2.5-flash': { pret: true, reel: true, complet: true, consignes: M.ie.EMPREINTE_CONSIGNES, ...o } });
      const deps = (verdicts, palier = 'payant') => ({
        utilisateurDe: async (req) => ({ id: req.headers.authorization.slice(7) }), cle: CLE, modele: 'gemini-2.5-flash', maintenant: () => T,
        lireAbonnement: async () => ({ plan: 'illimite', statut: 'active', fin_periode: '2099-01-01T00:00:00Z' }), lireCompteurs: async () => ({ annonce: 0, reponse: 0 }),
        lireGlobal: async () => 0, lireAlertes: async () => 0, articleConnu: async () => true,
        rpc: async (nom) => (nom === 'vrm_ia_prendre' ? { ok: true, data: { ok: true, credit: true, utilise: 1 } } : { ok: true, data: true }),
        fournisseur: async () => { appels.push(1); return { ok: true, texte: '{"texte":"Bonjour"}', usage: { promptTokenCount: 10, candidatesTokenCount: 5 } }; },
        proprietaire: async () => PROPRIO, palier, verdictsBanc: async () => verdicts,
      });
      let gn = 0;
      const demande = async (uid, verdicts, action = 'demande', palier = 'payant') => { const r = reponse(); await M.ie.routeIaEnLigne({ headers: { authorization: 'Bearer ' + uid } }, r, { action, sorte: 'reponse', article: 'conv:1', generation: 'gen' + String(++gn).padStart(8, '0'), texte: 'dispo ?' }, deps(verdicts, palier)); return r; };
      const cas = [['aucun banc', null], ['PAS PRÊT', OK({ pret: false })], ['à blanc', OK({ reel: false })], ['incomplet', OK({ complet: false })], ['consignes changées', OK({ consignes: 'ancienne0000000' })], ['autre modèle', { 'gemini-2.5-flash-lite': OK()['gemini-2.5-flash'] }]];
      for (const [nom, v] of cas) {
        appels.length = 0;
        const r = await demande(CLIENT, v);
        dit(r.code === 503 && r.corps.raison === 'pas-prete' && appels.length === 0, `P6 client, ${nom} ⇒ fermée (503 « pas-prete »), 0 appel`, `${r.code} ${JSON.stringify(r.corps)}`);
      }
      appels.length = 0;
      let r = await demande(CLIENT, undefined);
      dit(r.code === 503 && r.corps.raison === 'pas-su' && appels.length === 0, 'P6 client, verdicts illisibles ⇒ 503 « pas su », 0 appel', `${r.code}`);
      r = await demande(CLIENT, null, 'etat');
      dit(r.code === 200 && r.corps.actif === false && r.corps.ouverte === false, 'P6 client sans PRÊT : l\'état dit `actif: false` (l\'app ne la propose pas)', JSON.stringify(r.corps));
      appels.length = 0;
      r = await demande(PROPRIO, null);
      dit(r.code === 200 && appels.length === 1, 'P6 le propriétaire garde l\'accès (pour essayer) sans verdict', `${r.code}`);
      appels.length = 0;
      r = await demande(CLIENT, OK());
      dit(r.code === 200 && appels.length === 1, 'P6 client avec un verdict PRÊT réel, complet, consignes du jour ⇒ ouverte', `${r.code} ${JSON.stringify(r.corps)}`);
      r = await demande(CLIENT, OK(), 'etat');
      dit(r.code === 200 && r.corps.actif === true && r.corps.ouverte === true, 'P6 l\'état dit ouverte après PRÊT', JSON.stringify(r.corps));
      // (23 déc.) P7 LE PALIER PAYANT : l'absence d'entraînement chez Google n'est vraie qu'au palier PAYANT de l'API Gemini ;
      // sans `IA_EN_LIGNE_PALIER=payant` (confirmé par Julien), l'IA en ligne reste fermée aux clients, même après PRÊT.
      for (const pal of ['', 'gratuit', 'Payant?', null]) {
        appels.length = 0;
        r = await demande(CLIENT, OK(), 'demande', pal);
        dit(r.code === 503 && r.corps.raison === 'pas-prete' && appels.length === 0, `P7 client, PRÊT mais palier ${JSON.stringify(pal)} ⇒ fermée, 0 appel`, `${r.code} ${JSON.stringify(r.corps)}`);
        r = await demande(CLIENT, OK(), 'etat', pal);
        dit(r.code === 200 && r.corps.ouverte === false && r.corps.actif === false, `P7 état : palier ${JSON.stringify(pal)} ⇒ \`ouverte: false\``, JSON.stringify(r.corps));
      }
      dit(M.ie.palierIaEnLigne({ IA_EN_LIGNE_PALIER: ' Payant ' }) === 'payant' && M.ie.palierIaEnLigne({}) === '' && M.ie.palierPayantConfirme('payant') === true && M.ie.palierPayantConfirme('') === false,
        'P7 seul `IA_EN_LIGNE_PALIER=payant` confirme le palier ; rien posé ⇒ non confirmé', '');
      // e-mails
      const email = { owner: CLIENT, from: 'Mondial Relay <noreply@mondialrelay.fr>', subject: 'Votre colis 12345678 est disponible', texte: 'Votre colis est disponible au point relais. Pour le récupérer, le code est 482913.', connus: {} };
      const depsMail = (verdicts, palier = 'payant') => ({ allumee: true, choixVendeur: async () => true, cle: CLE, palier, modele: 'gemini-2.5-flash', verdictsBanc: async () => verdicts, fournisseur: async () => { appels.push(1); return { ok: true, texte: '{"code":"482913"}' }; },
        lireAbonnement: async () => ({ plan: 'illimite', statut: 'active', fin_periode: '2099-01-01T00:00:00Z' }), prendrePlafond: async () => ({ ok: true }), lireGabarit: async () => null, consigner: async () => {}, maintenant: () => T });
      appels.length = 0;
      let e = await M.em.lireParIa(email, depsMail(null));
      dit(e.appele === false && e.raison === 'pas-prete' && appels.length === 0, 'P6 e-mails sans PRÊT ⇒ pas d\'IA (« pas-prete »), 0 appel', JSON.stringify(e));
      e = await M.em.lireParIa(email, depsMail(undefined));
      dit(e.appele === false && e.raison === 'pas-su' && appels.length === 0, 'P6 e-mails, verdicts illisibles ⇒ rien appelé', JSON.stringify(e));
      e = await M.em.lireParIa(email, depsMail(OK()));
      dit(e.appele === true && appels.length === 1, 'P6 e-mails avec PRÊT ⇒ la lecture de secours reprend', JSON.stringify(e));
      appels.length = 0;
      e = await M.em.lireParIa(email, depsMail(OK(), ''));
      dit(e.appele === false && e.raison === 'palier' && appels.length === 0, 'P7 e-mails avec PRÊT mais palier non confirmé ⇒ rien appelé', JSON.stringify(e));
      // les vraies dépendances serveur portent la porte
      const d1 = M.ai.depsIaEnLigne();
      const srcInbound = fs.readFileSync(path.join(R, 'api', 'email-inbound.js'), 'utf8');
      const srcAi = fs.readFileSync(path.join(R, 'api', 'ai.js'), 'utf8');
      dit(/\n\s*palier: palierIaEnLigne\(\),/.test(srcAi) && /\n\s*palier: palierIaEnLigne\(\),/.test(srcInbound), 'P7 les dépendances de production (api/ai.js, api/email-inbound.js) lisent le palier', '');
      dit(typeof d1.verdictsBanc === 'function' && /verdictsBanc: \(\) => lireVerdictsBanc\(\),/.test(srcInbound), 'P6 les dépendances de production (api/ai.js, api/email-inbound.js) lisent les verdicts du banc', '');
    }
    // ── P7 ──
    console.log('P7 vercel.json');
    {
      const v = JSON.parse(fs.readFileSync(path.join(R, 'vercel.json'), 'utf8'));
      const f = (v.functions || {})['api/ai.js'] || {};
      const B = M.banc.BANC;
      dit(f.maxDuration * 1000 >= B.morceauMs + 2 * 25000 && f.maxDuration * 1000 < B.verrouMs && f.maxDuration <= 300, 'P7 api/ai.js : le temps d\'un morceau + un cas (2 appels de 25 s), moins que le verrou', JSON.stringify({ f, B }));
      dit(f.includeFiles === 'scripts/ia-qualite/{cas-*.json,photos/*.jpg}', 'P7 les cas et les photos sont livrés avec la fonction', f.includeFiles);
      dit(fs.readdirSync(path.join(R, 'api')).filter((x) => x.endsWith('.js')).length <= 12, 'P7 toujours ≤ 12 fonctions api/', '');
    }
  } finally {
    globalThis.fetch = fetchAvant; globalThis.setTimeout = minuteur;
    for (const k of Object.keys(garde)) console[k] = garde[k];
  }
}

module.exports = { fausseBase, charger, PROPRIO, CLIENT, CLE };
if (require.main === module) (async () => {
  console.log('audit-ia-banc-prod');
  const M = await charger(null);
  await juger(M);
  console.log(rouges ? `\n❌ audit-ia-banc-prod : ${verts} verts, ${rouges} rouge(s)` : `\n✅ audit-ia-banc-prod : ${verts} verts, 0 rouge`);
  let ko = rouges;
  if (process.argv.includes('--mutation')) {
    let attrapees = 0;
    const n = Object.keys(MUTATIONS).length;
    for (const m of Object.keys(MUTATIONS)) {
      const v0 = verts, r0 = rouges; bavard = false;
      let rouge;
      try { const Mm = await charger(m); await juger(Mm); rouge = rouges > r0; } catch (e) { rouge = /introuvable/.test(String(e && e.message)) ? false : true; if (!rouge) console.log('  ? ' + e.message); }
      verts = v0; rouges = r0; bavard = true;
      console.log(rouge ? `  ✓ mutation rouge : ${m}` : `  ✗ mutation VERTE : ${m}`);
      if (rouge) attrapees++;
    }
    console.log(`mutations : ${attrapees}/${n} rouges`);
    if (attrapees !== n) ko++;
  }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('audit-ia-banc-prod : panne —', e && e.stack); process.exit(1); });
