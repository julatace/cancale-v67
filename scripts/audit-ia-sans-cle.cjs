#!/usr/bin/env node
// Audit : « TOUTES LES FONCTIONS IA SANS AUCUNE CLÉ » (28 nov. 2026, lot ia-sans-cle). Récit : docs/passation/2026-11-28-ia-sans-cle.md.
// Julien : « je ne veux pas avoir à mettre de clé, ni pour moi ni pour les utilisateurs, débrouille-toi ». CLAUDE.md §2.9.
//   A  aucune interface ne demande une clé IA : ni `vrm_ai_key`, ni `ia-cle`, ni « sk-ant », ni texte traduit qui parle
//      d'une clé IA/Anthropic, ni appel de l'app à `/api/ai` hors détourage (code lu, commentaires retirés) ;
//   B  api/ai.js EXÉCUTÉ (fetch espionné) : rédaction, `reply`, `rangement`, GET ⇒ 410 `retire`, AUCUN appel sortant,
//      même avec `AI_API_KEY` posée et pour le propriétaire de l'installation ; le détourage reste routé ;
//      /api/compte?mode=ia-cle n'existe plus ;
//   C  chaque fonction IA a son moteur SANS CLÉ : rangement (modèle du navigateur ⇒ assistant guidé, audit-agent-rangement),
//      réponses (réponses rapides par mots-clés + « ✦ Proposer » du modèle du navigateur), traduction (Translator de Chrome,
//      sinon dit) ;
//   D  « ✦ Proposer » : une sortie SIMULÉE valide est posée ; texte vide, trou {…}, lien, e-mail, téléphone, clé en plus,
//      message refusé par la règle des messages ⇒ rien n'est posé ; la conversation finie par le vendeur ⇒ rien proposé ;
//      sans modèle ⇒ pas de puce.
// ⚠️ (22 déc., ia-en-ligne, décision finale de Julien) UNE exception, et une seule : l'IA EN LIGNE des offres payées
//    (Tout VRM, Illimité), sur la clé de VRM rangée dans UNE variable Vercel (`IA_EN_LIGNE_CLE`). Cet audit ne s'affaiblit
//    pas, il se resserre autour d'elle :
//   E  la clé n'est lue QUE par api/ai.js (`depsIaEnLigne`), le fournisseur n'est appelé QUE par api/_lib/ia-en-ligne.js
//      (`fournisseurGemini`, après `vrm_ia_prendre`) ; aucune autre variable de clé IA (AI_API_KEY, ANTHROPIC…) n'est lue
//      nulle part ; rien côté navigateur (src/, public/, extension) ne nomme la clé, l'hôte du fournisseur ni son en-tête ;
//      l'app n'appelle l'IA du serveur QUE par src/iaEnLigne.js (`/api/ai?mode=en-ligne`) ;
//   B  api/ai.js EXÉCUTÉ : sans session ⇒ 401, sans `IA_EN_LIGNE_CLE` ⇒ « pas branché » — dans les deux cas AUCUN appel
//      sortant au fournisseur, et la clé n'est jamais dans la réponse ; les autres modes restent 410.
//    Les gardes elles-mêmes (abonné payé lu en base, compteur atomique, plafonds, « pas su » ⇒ aucun appel) :
//    scripts/audit-ia-en-ligne.cjs, qui EXÉCUTE la route avec un faux fournisseur.
// `--mutation` : réaffaiblit chaque règle dans une copie et vérifie que l'audit rougit.
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = path.join(__dirname, '..', 'node_modules');
const esbuild = require(path.join(NM, 'esbuild'));

const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([^:'"`])\/\/.*$/gm, '$1');
function fichiers(dir, ext) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...fichiers(p, ext)); else if (ext.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}
function charger(racine) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ia-sans-cle-'));
  const entree = path.join(dir, 'e.js');
  fs.writeFileSync(entree, `export * as rep from ${JSON.stringify(path.join(racine, 'src/reponseNavigateur.js'))};
export * as nav from ${JSON.stringify(path.join(racine, 'src/iaNavigateur.js'))};
export * as rr from ${JSON.stringify(path.join(racine, 'src/reponsesRapides.js'))};
export * as sur from ${JSON.stringify(path.join(racine, 'src/messageSur.js'))};
export * as abo from ${JSON.stringify(path.join(racine, 'src/abonnement/etatAbonnement.js'))};
export * as porte from ${JSON.stringify(path.join(racine, 'src/abonnement/porteIa.js'))};
export * as pr from ${JSON.stringify(path.join(racine, 'api/_lib/plan-regle.js'))};
export * as iel from ${JSON.stringify(path.join(racine, 'api/_lib/ia-en-ligne.js'))};`);
  const out = path.join(dir, 'b.cjs');
  esbuild.buildSync({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent', nodePaths: [NM] });
  return require(out);
}

async function juger(racine, bavard = true) {
  let ok = 0, ko = 0;
  const dit = (c, nom, detail) => { if (c) { ok++; if (bavard) console.log('  ✓ ' + nom); } else { ko++; if (bavard) console.log('  ✗ ' + nom + (detail ? '\n     ' + String(detail).slice(0, 300) : '')); } };

  // ── A. Aucune demande de clé IA dans l'interface ──
  {
    const src = fichiers(path.join(racine, 'src'), ['.js', '.jsx']).filter((f) => !f.includes(path.join('src', 'i18n')));
    const fautes = [];
    for (const f of src) {
      const t = sansCommentaires(fs.readFileSync(f, 'utf8'));
      const rel = path.relative(racine, f);
      if (/vrm_ai_key/.test(t)) fautes.push(rel + ' : vrm_ai_key');
      if (/mode=ia-cle|ia-cle'/.test(t)) fautes.push(rel + ' : ia-cle');
      if (/sk-ant/.test(t)) fautes.push(rel + ' : sk-ant');
      if (/['"`]\/api\/ai(\?usage=[a-z]+)?['"`]/.test(t)) fautes.push(rel + ' : appel /api/ai (hors détourage)');
      // (22 déc.) L'IA en ligne : UN seul chemin, src/iaEnLigne.js — jamais un autre écran, jamais une autre forme.
      // (22 déc., lot ia-banc-prod) Seule autre adresse permise : le banc qualité du PROPRIÉTAIRE (Administration), qui n'appelle
      // l'IA que côté serveur sous budget — et rien d'autre que `?mode=banc` dans ce fichier.
      const banc = rel === path.join('src', 'admin', 'BlocBancIa.jsx') && /const ROUTE = '\/api\/ai\?mode=banc';/.test(t) && (t.match(/\/api\/ai\?/g) || []).length === 1;
      if (/\/api\/ai\?/.test(t) && !banc && !(rel === path.join('src', 'iaEnLigne.js') && /ROUTE_EN_LIGNE = '\/api\/ai\?mode=en-ligne'/.test(t))) fautes.push(rel + ' : appel /api/ai? hors src/iaEnLigne.js');
    }
    dit(!fautes.length, 'A aucun écran ne lit, ne demande ni n\'envoie une clé IA, aucun appel à l\'IA du serveur', fautes.join(' · '));
    const i18n = fichiers(path.join(racine, 'src', 'i18n', 'langues'), ['.js']);
    const textes = [];
    const CLE = /(clé|cle) (ia|api ia|anthropic)|ta clé ia|ai key|your key[^"]*anthropic|anthropic|sk-ant|clave de (ia|la ia)\b|tu clave[^"]*\bia\b|chiave (ia\b|dell['’]ia\b)|ki-schlüssel|dein(en)? schlüssel[^"]*ki/i;
    // (17 déc.) mots entiers : « copia », « della cassaforte » (la clé Photoroom) ne sont pas une clé IA
    for (const f of i18n) for (const [, k, v] of fs.readFileSync(f, 'utf8').matchAll(/^\s*"([^"]+)":\s*"((?:[^"\\]|\\.)*)"/gm)) if (CLE.test(v)) textes.push(path.relative(racine, f) + ' ' + k);
    dit(!textes.length, 'A aucun texte (5 langues) ne parle d\'une clé IA', textes.slice(0, 8).join(' · '));
    const leg = fs.readFileSync(path.join(racine, 'public', 'legal', 'confidentialite.html'), 'utf8');
    // (22 déc.) Un seul fournisseur d'IA nommé : celui de l'IA en ligne (Google, API Gemini, niveau payant, sans entraînement).
    dit(!/Anthropic|OpenAI|Mistral/.test(leg) && /API Gemini, niveau payant/.test(leg) && /n’utilise ni ces données ni les réponses pour améliorer ses produits ou entraîner ses modèles/.test(leg), 'A la politique de confidentialité nomme le SEUL fournisseur d\'IA (Google, API Gemini payante, sans entraînement)', '');
  }

  // ── E. (22 déc.) La clé de l'IA en ligne : un seul lecteur, un seul appelant, rien côté navigateur ──
  {
    const api = fichiers(path.join(racine, 'api'), ['.js']);
    const lecteurs = [], appelants = [], autres = [];
    for (const f of api) {
      const t = sansCommentaires(fs.readFileSync(f, 'utf8')); const rel = path.relative(racine, f);
      if (/IA_EN_LIGNE_CLE/.test(t)) lecteurs.push(rel);
      if (/generativelanguage\.googleapis\.com|x-goog-api-key|api\.anthropic\.com|api\.openai\.com/.test(t)) appelants.push(rel);
      if (/process\.env\.(AI_API_KEY|ANTHROPIC_API_KEY|OPENAI_API_KEY|GEMINI_API_KEY|GOOGLE_API_KEY)|IA_PACK_CLE/.test(t)) autres.push(rel);
    }
    // (22 déc., lot ia-banc-prod) UN SEUL lecteur : api/_lib/ia-en-ligne.js (`cleIaEnLigne`, `cleIaPosee`). La route de l'IA
    // en ligne, la lecture de secours des e-mails, le banc serveur et l'Administration passent par ces fonctions.
    const LECTEURS_PERMIS = [path.join('api', '_lib', 'ia-en-ligne.js')];
    dit(JSON.stringify(lecteurs.slice().sort()) === JSON.stringify(LECTEURS_PERMIS), 'E la clé IA_EN_LIGNE_CLE n\'est lue QUE par api/_lib/ia-en-ligne.js (cleIaEnLigne)', lecteurs.join(' · '));
    { const ad = sansCommentaires(fs.readFileSync(path.join(racine, 'api', '_lib', 'admin-emails-ia.js'), 'utf8'));
      dit(!/IA_EN_LIGNE_CLE|cleIaEnLigne/.test(ad) && /branche:\s*cleIaPosee\(env\)/.test(ad), 'E l\'Administration ne rend que la PRÉSENCE de la clé (un booléen), jamais sa valeur', ''); }
    { const ie0 = sansCommentaires(fs.readFileSync(path.join(racine, 'api', '_lib', 'ia-en-ligne.js'), 'utf8'));
      const lect = ie0.match(/IA_EN_LIGNE_CLE/g) || [];
      dit(lect.length === 1 && /export const cleIaEnLigne = \(env = process\.env\) => String\(\(env && env\.IA_EN_LIGNE_CLE\) \|\| ''\)\.trim\(\);/.test(ie0), 'E ia-en-ligne.js lit la clé UNE fois (cleIaEnLigne), sans autre clé en repli', `${lect.length} lecture(s)`); }
    dit(JSON.stringify(appelants) === JSON.stringify([path.join('api', '_lib', 'ia-en-ligne.js')]), 'E le fournisseur d\'IA n\'est appelé QUE par api/_lib/ia-en-ligne.js', appelants.join(' · '));
    dit(!autres.length, 'E aucune autre clé d\'IA n\'est lue nulle part (AI_API_KEY, ANTHROPIC, OPENAI, GEMINI…)', autres.join(' · '));
    const ie = sansCommentaires(fs.readFileSync(path.join(racine, 'api', '_lib', 'ia-en-ligne.js'), 'utf8'));
    const iPrendre = ie.indexOf("deps.rpc('vrm_ia_prendre'"), iAppel = ie.indexOf('deps.fournisseur(');
    const nFetch = (ie.match(/\bfetch\s*\(|fetcher\s*\(/g) || []).length;
    // (22 déc., lot ia-banc-prod) deux fetch exactement : la génération (fournisseurGemini) et la LISTE des modèles (GET, sans corps,
    // pour le banc serveur) ; aucun autre.
    const liste = /export async function listerModelesGemini\([\s\S]*?fetcher\(`https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\?pageSize=1000[^`]*`, \{ method: 'GET', headers: \{ 'x-goog-api-key': cle \} \}\)/.test(ie);
    dit(iPrendre > 0 && iAppel > iPrendre && ie.indexOf('deps.fournisseur(', iAppel + 1) < 0 && nFetch === 2 && liste && /export async function fournisseurGemini\(/.test(ie),
      'E un seul appel au fournisseur, APRÈS la réservation en base (vrm_ia_prendre) ; deux fetch : fournisseurGemini et la liste des modèles (GET)', `prendre@${iPrendre} appel@${iAppel} fetch×${nFetch} liste=${liste}`);
    const nav = [...fichiers(path.join(racine, 'src'), ['.js', '.jsx']), ...fichiers(path.join(racine, 'public'), ['.js', '.html']), ...(fs.existsSync(path.join(racine, 'vinted-sync-extension')) ? fichiers(path.join(racine, 'vinted-sync-extension'), ['.js', '.html']) : [])];
    const fuites = [];
    for (const f of nav) { const t = fs.readFileSync(f, 'utf8'); if (/IA_EN_LIGNE_CLE|generativelanguage\.googleapis|x-goog-api-key|AIza[0-9A-Za-z_-]{20,}/.test(t)) fuites.push(path.relative(racine, f)); }
    dit(!fuites.length, 'E rien côté navigateur (src, public, extension) ne nomme la clé, l\'hôte ou l\'en-tête du fournisseur', fuites.slice(0, 6).join(' · '));
  }

  // ── B. api/ai.js exécuté : plus aucune IA serveur ──
  {
    const sorties = [];
    const fetchAvant = globalThis.fetch;
    globalThis.fetch = async (u) => { sorties.push(String(u)); return new Response('{}', { status: 200 }); };
    process.env.AI_API_KEY = 'cle-de-julien'; process.env.ANTHROPIC_API_KEY = 'cle-de-julien'; process.env.VRM_OWNER_UID = '11111111-1111-4111-8111-111111111111';
    let ai = null;
    try { ai = await import('file://' + path.join(racine, 'api', 'ai.js') + '?t=' + Date.now()); } catch (e) { dit(false, 'B api/ai.js se charge', e.message); }
    const res = () => { const r = { code: 0, corps: null, h: {}, setHeader(k, v) { r.h[k] = v; }, status(c) { r.code = c; return r; }, json(o) { r.corps = o; return r; }, end() { return r; }, send(o) { r.corps = o; return r; } }; return r; };
    if (ai) {
      const cas = [
        ['rédaction', { method: 'POST', query: {}, headers: { authorization: 'Bearer a.b.c' }, body: { title: 'Nike', key: 'sk-ant-du-vendeur-0123456789abcdef' } }],
        ['aide à la réponse', { method: 'POST', query: {}, headers: { authorization: 'Bearer a.b.c' }, body: { mode: 'reply', message: 'dispo ?' } }],
        ['rangement', { method: 'POST', query: {}, headers: { authorization: 'Bearer a.b.c' }, body: { mode: 'rangement', historique: [] } }],
        ['sonde GET', { method: 'GET', query: {}, headers: {} }],
        ['sonde du rangement', { method: 'GET', query: { usage: 'rangement' }, headers: { authorization: 'Bearer a.b.c' } }],
      ];
      for (const [nom, req] of cas) {
        sorties.length = 0; const r = res();
        try { await ai.default(req, r); } catch (e) { r.code = -1; r.corps = { e: e.message }; }
        dit(r.code === 410 && r.corps && r.corps.reason === 'retire' && r.corps.ready !== true && sorties.length === 0, `B ${nom} ⇒ 410 « retire », aucun appel sortant (même AI_API_KEY posée)`, `HTTP ${r.code} ${JSON.stringify(r.corps)} sorties=${JSON.stringify(sorties)}`);
      }
      // (22 déc.) L'IA en ligne, exécutée : sans session ⇒ 401 ; sans clé ⇒ « pas branché » ; aucun appel au fournisseur,
      //    la clé jamais renvoyée ; une autre clé d'IA posée ne la remplace pas.
      {
        const envoyer = async (q, req) => { sorties.length = 0; const r = res(); try { await ai.default({ method: 'POST', query: q, headers: {}, ...req }, r); } catch (e) { r.code = -1; r.corps = { e: e.message }; } return r; };
        const versIa = () => sorties.filter((u) => /generativelanguage|anthropic|openai/.test(u));
        process.env.IA_EN_LIGNE_CLE = 'AIzaCleDeVrmPourLeTest000000000000';
        let r = await envoyer({ mode: 'en-ligne' }, { body: { action: 'demande', sorte: 'reponse', article: 'a1', generation: 'g1234567', texte: 'dispo ?' } });
        dit(r.code === 401 && versIa().length === 0 && !JSON.stringify(r.corps).includes('AIzaCleDeVrm'), 'B IA en ligne sans session ⇒ 401, aucun appel au fournisseur, la clé jamais renvoyée', `HTTP ${r.code} ${JSON.stringify(r.corps)} ${JSON.stringify(versIa())}`);
        r = await envoyer({ mode: 'en-ligne' }, { method: 'GET' });
        dit(r.code === 405 && versIa().length === 0, 'B IA en ligne : POST seulement', `HTTP ${r.code}`);
        r = await envoyer({}, { body: { mode: 'reply', message: 'x' } });
        dit(r.code === 410 && versIa().length === 0, 'B les autres modes restent 410 même avec la clé de l\'IA en ligne posée', `HTTP ${r.code}`);
        delete process.env.IA_EN_LIGNE_CLE;
        let deps = null; try { deps = ai.depsIaEnLigne(); } catch (_) {}
        dit(!!deps && deps.cle === '', 'B sans IA_EN_LIGNE_CLE, la route n\'a AUCUNE clé (AI_API_KEY ou ANTHROPIC posées ne la remplacent pas)', deps ? JSON.stringify(deps.cle) : 'depsIaEnLigne absent');
      }
      const src = sansCommentaires(fs.readFileSync(path.join(racine, 'api', 'ai.js'), 'utf8'));
      // (18 déc., sans-cle-detourage) Le détourage serveur (service tiers à clé) est RETIRÉ lui aussi : la route ne route plus
      //    rien (scripts/audit-photoroom-cle.cjs l'EXÉCUTE : 410, aucun appel sortant).
      dit(!/handleDetourage|import\s[^;]*detourage/.test(src), 'B plus aucun détourage serveur dans /api/ai (il se fait dans le navigateur)', '');
    }
    globalThis.fetch = fetchAvant;
    delete process.env.AI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
    const compte = sansCommentaires(fs.readFileSync(path.join(racine, 'api', 'compte.js'), 'utf8'));
    dit(!/mode === 'ia-cle'/.test(compte) && !fs.existsSync(path.join(racine, 'api', '_lib', 'ia-cle.js')), 'B /api/compte?mode=ia-cle et le coffre de clé IA n\'existent plus', '');
    const nApi = fs.readdirSync(path.join(racine, 'api')).filter((f) => f.endsWith('.js')).length;
    dit(nApi <= 12, 'B toujours ≤ 12 fonctions api/', nApi);
  }

  // ── C. Chaque fonction IA a son moteur sans clé ──
  {
    const lire = (f) => sansCommentaires(fs.readFileSync(path.join(racine, f), 'utf8'));
    const ar = lire('src/rangement/AssistantRangement.jsx');
    dit(/etatModele\(/.test(ar) && /demarrer\(ctx\)/.test(ar), 'C rangement : modèle du navigateur, sinon l\'assistant guidé (entretien.js)', '');
    const rra = lire('src/ReponsesRapidesApp.jsx');
    dit(/rrPropositions\(/.test(rra) && /<ReponseNavigateur /.test(rra), 'C réponses : réponses rapides par mots-clés + « ✦ Proposer » du modèle du navigateur', '');
    const tl = lire('src/TraduireLocal.jsx');
    dit(/window\.Translator\.create/.test(tl) && /TraductionAbsente/.test(tl) && !/fetch\s*\(/.test(tl), 'C traduction : le Translator intégré au navigateur, sinon dit — aucun réseau', '');
    const rn = lire('src/ReponseNavigateur.jsx') + lire('src/reponseNavigateur.js') + lire('src/iaNavigateur.js');
    dit(!/fetch\s*\(|XMLHttpRequest|sendBeacon/.test(rn), 'C le modèle du navigateur : aucun appel réseau (rien ne part chez un tiers)', '');
    dit(/modele !== 'disponible'/.test(lire('src/ReponseNavigateur.jsx')), 'C « ✦ Proposer » n\'apparaît que si le modèle est prêt (jamais un bouton mort)', '');
  }

  // ── D. « ✦ Proposer » : la validation ──
  {
    let M = null;
    try { M = charger(racine); } catch (e) { dit(false, 'D les modules se chargent', e.message); }
    if (M) {
      const { rep: P, nav: N, sur: S } = M;
      // (23 déc.) « pas su » ferme l'IA : le banc publie un plan avec IA (19,99 €) avant de juger le modèle.
      if (M.abo && M.abo.publierAbonnement) M.abo.publierAbonnement({ ok: true, plan: 'pro', acces: true, statut: 'active' });
      const sur = (t) => !S.risquesMessage(String(t || ''), 'vinted').length;
      const msgs = [{ deMoi: false, texte: 'Bonjour, elle taille comment ?' }];
      const faux = (sortie) => ({ LanguageModel: { availability: async () => 'available', create: async () => ({ prompt: async () => sortie, destroy() {} }) } });
      const s = await N.ouvrirSession({ systeme: P.consigneReponse('fr'), w: faux('{"texte":"Bonjour ! Elle taille normalement, prends ta pointure habituelle."}') });
      const j = await N.demanderJSON(s, P.messageReponse({ messages: msgs, vars: { article: 'Nike Air Max 90', taille: '42' } }), P.SCHEMA_REPONSE_MESSAGE);
      const t = j.ok ? P.lireReponse(j.objet, { sur }) : null;
      dit(t === 'Bonjour ! Elle taille normalement, prends ta pointure habituelle.', 'D une réponse simulée valide est posée dans le champ', JSON.stringify(j));
      const mauvais = [
        ['vide', { texte: '  ' }], ['trou {pseudo}', { texte: 'Salut {pseudo} !' }], ['trou [prix]', { texte: 'Je te la fais à [prix]' }],
        ['lien', { texte: 'Regarde https://exemple.test/x' }], ['e-mail', { texte: 'Écris-moi à moi@exemple.fr' }],
        ['téléphone', { texte: 'Appelle le 06 12 34 56 78' }], ['clé en plus', { texte: 'Ok', envoyer: true }], ['trop long', { texte: 'a'.repeat(700) }],
        ['pas un objet', 'Bonjour'],
      ];
      for (const [nom, o] of mauvais) dit(P.lireReponse(o, { sur: () => true }) === null, 'D refusé par VRM même si la règle des messages laissait passer : ' + nom, JSON.stringify(o).slice(0, 80));
      dit(P.lireReponse({ texte: 'Paie-moi par virement en dehors de la plateforme' }, { sur: () => false }) === null, 'D refusé : la règle des messages dit non', '');
      dit(P.aRepondre(msgs) === true && P.aRepondre([...msgs, { deMoi: true, texte: 'Normal.' }]) === false && P.aRepondre([]) === false, 'D rien à proposer quand le dernier mot est le sien (ou fil vide)', '');
      const m = P.messageReponse({ messages: msgs, vars: { article: 'Nike', prix: 50 } });
      dit(/"prix":"50 €"/.test(m) && !/prix_mini|undefined|null/.test(m), 'D le modèle ne reçoit que ce qui est SU (jamais le prix mini)', m.slice(0, 160));
      dit(await N.etatModele({ w: {} }) === 'absente', 'D sans modèle ⇒ absente ⇒ pas de puce', '');
    }
  }
  // ── F. (23 déc., décision de Julien : « le 2 oui on garde pour 19 et 24 on fait les deux ») L'EXCEPTION, jugée : l'IA en
  //    ligne sur la clé de VRM pour 19,99 € (`pro`) et 24,99 € (`illimite`) SEULEMENT, derrière le verdict « PRÊT » ;
  //    fermée au Gratuit, à 9,99 €, à l'ancien Solo et quand on ne sait pas ; écrite dans CLAUDE.md §2.9 et dans les CGV. ──
  {
    let M = null; try { M = charger(racine); } catch (e) { dit(false, 'F les règles de l’IA en ligne se chargent', e.message); }
    if (M && M.pr && M.iel) {
      const T = Date.parse('2026-12-23T12:00:00Z'), fin = '2027-01-23T00:00:00Z';
      const d = (plan) => M.pr.droitsIa({ abonnement: plan === undefined ? null : { plan, statut: 'active', fin_periode: fin }, maintenant: T });
      const ouvert = (x) => x.annonces > 0 || x.reponses > 0;
      dit(ouvert(d('pro')) && ouvert(d('illimite')), 'F 19,99 € et 24,99 € ont des crédits d’IA en ligne', JSON.stringify([d('pro'), d('illimite')]));
      // (24 déc., décision de Julien « 10 annonces IA offertes à 9,99 € », lot essentiel-leger / ia-offertes-chrome) : 9,99 €
      // (`extension`) a 10 ANNONCES OFFERTES (`offertes: true`), AUCUNE réponse — jamais l'IA en ligne complète.
      { const e = d('extension'); dit(e.offertes === true && e.annonces === 10 && e.reponses === 0, 'F 9,99 € : 10 annonces IA offertes, aucune réponse', JSON.stringify(e)); }
      for (const p of ['gratuit', 'solo', null, undefined, 'inconnu']) dit(!ouvert(d(p)), `F aucun crédit d’IA en ligne pour ${p === undefined ? '« pas su »' : JSON.stringify(p)}`, JSON.stringify(d(p)));
      const IA = M.pr.IA_EN_LIGNE || {};
      dit(Object.keys(IA).sort().join(',') === 'extension,illimite,pro' && IA.extension && IA.extension.offertes === true && !IA.pro.offertes && !IA.illimite.offertes,
        'F IA_EN_LIGNE ne porte que pro, illimite et les annonces OFFERTES de 9,99 €', Object.keys(IA).join(','));
      const ok1 = { 'gemini-2.5-flash': { pret: true, reel: true, complet: true, consignes: M.iel.EMPREINTE_CONSIGNES } };
      dit(M.iel.iaOuverteDe(ok1, 'gemini-2.5-flash') === true && M.iel.iaOuverteDe({}, 'gemini-2.5-flash') === false && M.iel.iaOuverteDe(null, 'gemini-2.5-flash') === false
        && M.iel.iaOuverteDe({ 'gemini-2.5-flash': { ...ok1['gemini-2.5-flash'], reel: false } }, 'gemini-2.5-flash') === false,
        'F la porte « PRÊT » : seul un verdict réel, complet, sur les consignes en service ouvre l’IA en ligne', '');
      const route = sansCommentaires(fs.readFileSync(path.join(racine, 'api/_lib/ia-en-ligne.js'), 'utf8'));
      dit(/if \(!iaOuverteDe\(v, deps\.modele \|\| MODELE_DEFAUT\)\) return repondre\(res, 503, PAS_PRETE\);/.test(route), 'F la route refuse un client tant que le banc n’a pas dit PRÊT', '');
      const cgv = fs.readFileSync(path.join(racine, 'public/legal/cgv.html'), 'utf8');
      const pro = IA.pro || {}, ill = IA.illimite || {}; const n = (x) => Number(x).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');
      dit(cgv.includes('id="ia-en-ligne"') && cgv.includes(`${n(pro.annonces)} annonces et ${n(pro.reponses)} réponses`) && cgv.includes(`${n(ill.annonces)} annonces et ${n(ill.reponses)} réponses`),
        'F les CGV disent les crédits d’IA_EN_LIGNE (19,99 € et 24,99 €)', '');
      const conf = fs.readFileSync(path.join(racine, 'public/legal/confidentialite.html'), 'utf8');
      dit(conf.includes('Google LLC (API Gemini, niveau payant)') && /palier payant/.test(conf) && /entraîner/.test(conf) && /chapitre V/.test(conf) && /lecture de secours/.test(conf),
        'F la confidentialité nomme Google (API Gemini, niveau payant), le palier payant, l’absence d’entraînement, le chapitre V, les fonctions', '');
      dit(typeof M.iel.palierPayantConfirme === 'function' && M.iel.palierPayantConfirme('payant') === true && M.iel.palierPayantConfirme('') === false && M.iel.palierPayantConfirme(undefined) === false,
        'F le palier payant n’est confirmé que par `IA_EN_LIGNE_PALIER=payant` (confirmé par Julien) ; rien posé ⇒ fermée', '');
      dit(/if \(!palierPayantConfirme\(deps\.palier\)\) return repondre\(res, 503, PAS_PRETE\);/.test(route), 'F la route refuse un client tant que le palier payant n’est pas confirmé', '');
      // (23 déc., correction légale) 24,99 € est PLAFONNÉ : rien de ce qui parle de l'IA EN LIGNE ne dit « illimité » / « sans
      // limite » (5 langues, CGV, confidentialité) ; le compteur montre le vrai plafond (`illimiteAffiche` faux partout).
      const ILL = /illimit|sans limite|unlimited|ilimitad|sin l[ií]mite|senza limit|unbegrenzt|unbeschr[äa]nkt|no limit/i;
      dit(Object.values(IA).every((x) => x && x.illimiteAffiche === false), 'F aucune offre n’affiche l’IA en ligne « illimitée » (illimiteAffiche faux)', JSON.stringify(IA));
      const parIa = (cgv.split('id="ia-en-ligne"')[1] || '').split('</p>')[0] + (conf.split('id="ia-en-ligne"')[1] || '').split('</p>')[0];
      const iaRangees = conf.split('<tr>').filter((r) => /IA en ligne/.test(r)).join(' ');
      dit(!!parIa && !ILL.test(parIa.replace(/l’intelligence artificielle intégrée à ton navigateur[^.]*\./, '')) && !ILL.test(iaRangees), 'F CGV et confidentialité : l’IA en ligne jamais dite « sans limite » / « illimitée »', (parIa.match(ILL) || iaRangees.match(ILL) || [''])[0]);
      const clesIa = [];
      for (const l of ['fr', 'en', 'es', 'it', 'de']) { let t = ''; for (const f of [`src/i18n/langues/${l}-accueil.js`, `src/i18n/langues/${l}/iaEnLigne.js`]) { try { t += fs.readFileSync(path.join(racine, f), 'utf8') + '\n'; } catch (_) {} }
        for (const m of t.matchAll(/"(iaEnLigne\.(?!chrome)[A-Za-z.]+)":\s*"([^"]*)"/g)) if (ILL.test(m[2])) clesIa.push(l + ':' + m[1]); }
      dit(clesIa.length === 0, 'F les textes de l’IA en ligne (5 langues) ne disent jamais « illimitée » : le vrai plafond par mois', clesIa.join(', '));
      { let nv = ''; try { nv = fs.readFileSync(path.join(racine, 'src/nouveautes.js'), 'utf8') + fs.readFileSync(path.join(racine, 'src/nouveautesLangues.js'), 'utf8'); } catch (_) {}
        const fautives = nv.split('\n').filter((l) => /24,99|€24\.99/.test(l) && /(annonces|listings|anuncios|annunci|Anzeigen)/.test(l) && (ILL.test(l) || /no limit|ohne Limit/i.test(l)));
        dit(fautives.length === 0, 'F « Quoi de neuf » ne dit jamais l’IA en ligne « sans limite » à 24,99 €', fautives.join(' | ').slice(0, 200)); }
      // (23 déc.) Les clés iaEnLigne.* vivent aussi dans src/i18n/langues/<l>/iaEnLigne.js : les deux fichiers sont lus.
      dit(/"iaEnLigne\.[A-Za-z.]+":\s*"[^"]*jusqu’à \{a\} annonces et \{r\} réponses par mois/.test(['src/i18n/langues/fr-accueil.js', 'src/i18n/langues/fr/iaEnLigne.js'].map((f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } }).join('\n')), 'F le texte du plafond dit « jusqu’à N annonces et N réponses par mois »', '');
      let md = ''; try { md = fs.readFileSync(path.join(racine, 'CLAUDE.md'), 'utf8'); } catch (_) { md = ''; }
      const s29 = (md.split('\n10. ')[0].split('\n9. **Aucune fonction payante')[1] || '');
      dit(/23 déc\./.test(s29) && /on garde pour 19 et 24/.test(s29) && /PRÊT/.test(s29), 'F CLAUDE.md §2.9 porte l’exception (23 déc., pro/illimite, verdict PRÊT)', '');
    }
  }
  return { ok, ko };
}

const MUTATIONS = [
  ['src/reponseNavigateur.js', "if (/[{}<>]|\\[\\s*[A-Za-zÀ-ÿ_]+\\s*\\]/.test(t)) return null;", '', 'un trou {…} est posé'],
  ['src/reponseNavigateur.js', "if (/https?:\\/\\/|www\\.|@[a-z0-9-]+\\.[a-z]{2,}/i.test(t)) return null;", '', 'un lien est posé'],
  ['src/reponseNavigateur.js', "try { if (!sur(t)) return null; } catch (_) { return null; }", '', 'la règle des messages est ignorée'],
  ['src/reponseNavigateur.js', "if (Object.keys(o).some((k) => k !== 'texte')) return null;", '', 'une clé en plus passe'],
  ['src/ReponseNavigateur.jsx', "if (modele !== 'disponible' || !onChoisir || !aRepondre(messages)) return null;", "if (!onChoisir) return null;", 'la puce s\'affiche sans modèle'],
  ['api/ai.js', "res.status(410).json({ ok: false, ready: false, reason: 'retire'", "await fetch('https://api.anthropic.com/v1/messages', { headers: { 'x-api-key': process.env.AI_API_KEY } }); res.status(410).json({ ok: false, ready: false, reason: 'retire'", 'api/ai.js rappelle un fournisseur d\'IA'],
  ['api/_lib/ia-en-ligne.js', "String((env && env.IA_EN_LIGNE_CLE) || '').trim();", "String((env && (env.IA_EN_LIGNE_CLE || env.AI_API_KEY)) || '').trim();", 'une autre clé d\'IA remplace celle de l\'IA en ligne'],
  ['api/ai.js', "  cle: cleIaEnLigne(),", "  cle: process.env.IA_EN_LIGNE_CLE || '',", 'api/ai.js relit la clé lui-même'],
  ['api/_lib/admin-emails-ia.js', "branche: cleIaPosee(env),", "branche: !!String(env.IA_EN_LIGNE_CLE || '').trim(),", 'l\'Administration relit la clé elle-même'],
  ['src/iaEnLigne.js', "export const ROUTE_EN_LIGNE = '/api/ai?mode=en-ligne';", "export const ROUTE_EN_LIGNE = '/api/ai?mode=en-ligne'; export const ENTETE = 'x-goog-api-key';", 'le navigateur nomme l\'en-tête du fournisseur'],
  ['src/iaNavigateur.js', "export function choisirMoteur(", "export const appelServeur = () => fetch('/api/ai?mode=en-ligne'); export function choisirMoteur(", 'un autre fichier de l\'app appelle l\'IA du serveur'],
  ['api/_lib/ia-en-ligne.js', "  const ab = await deps.lireAbonnement(u.id);\n  if (ab === undefined) return repondre(res, 503, PAS_SU);\n  const droits = droitsIa({ abonnement: ab, maintenant, proprietaire: await proprietaireDe(deps, u.id) });\n  const total", "  await deps.fournisseur({ cle: deps.cle, texte: d.texte });\n  const ab = await deps.lireAbonnement(u.id);\n  if (ab === undefined) return repondre(res, 503, PAS_SU);\n  const droits = droitsIa({ abonnement: ab, maintenant, proprietaire: await proprietaireDe(deps, u.id) });\n  const total", 'le fournisseur est appelé avant les gardes'],
  ['api/compte.js', "const CGV_VERSION =", "const IA = process.env.IA_EN_LIGNE_CLE; const CGV_VERSION =", 'une 2e route lit la clé'],
  ['public/legal/confidentialite.html', 'Google LLC (API Gemini, niveau payant)', 'Google LLC (API Gemini)', 'la confidentialité ne dit plus « niveau payant »'],
  ['api/_lib/plan-offres.js', "export const IA_EN_LIGNE = Object.freeze({", "export const IA_EN_LIGNE = Object.freeze({\n  extension: Object.freeze({ annonces: 5, reponses: 50, illimiteAffiche: false, budgetCentimes: 50 }),", '9,99 € reçoit des crédits d’IA en ligne'],
  ['api/_lib/plan-regle.js', "(iaPermise(plan) && Object.prototype.hasOwnProperty.call(IA_EN_LIGNE, plan) ? IA_EN_LIGNE[plan] : null)", "(IA_EN_LIGNE[plan] || IA_EN_LIGNE.pro)", '« pas su » ou Gratuit reçoit les crédits de 19,99 €'],
  ['api/_lib/ia-en-ligne.js', "if (!iaOuverteDe(v, deps.modele || MODELE_DEFAUT)) return repondre(res, 503, PAS_PRETE);", "if (false) return repondre(res, 503, PAS_PRETE);", 'la route ouvre sans verdict PRÊT'],
  ['api/_lib/ia-en-ligne.js', "v.pret === true && v.reel === true", "v.pret === true", 'une passe à blanc vaut PRÊT'],
  ['public/legal/cgv.html', '25 annonces et 500 réponses', '50 annonces et 500 réponses', 'les CGV promettent d’autres crédits'],
  ['CLAUDE.md', 'on garde pour 19 et 24', 'on garde', 'CLAUDE.md §2.9 perd l’exception'],
  ['api/_lib/plan-offres.js', "annonces: 2000, reponses: 20000, illimiteAffiche: false", "annonces: 2000, reponses: 20000, illimiteAffiche: true", '24,99 € de nouveau affiché « illimité »'],
  ['public/legal/cgv.html', 'offre à 24,99 € : jusqu’à 2 000 annonces et 20 000 réponses par mois.', 'offre à 24,99 € : sans limite (au plus 2 000 annonces et 20 000 réponses par mois).', 'les CGV disent « sans limite » à 24,99 €'],
  ['src/nouveautesLangues.js', "'From €19.99: 25 listings a month. At €24.99: up to 2,000.'", "'From €19.99: 25 listings a month. At €24.99: no limit.'", '« Quoi de neuf » redit « no limit »'],
  ['src/i18n/langues/de-accueil.js', '"iaEnLigne.illimite": "Online-KI: bis zu {a} Anzeigen und {r} Antworten pro Monat"', '"iaEnLigne.illimite": "Online-KI: unbegrenzt"', 'un texte traduit redit « illimitée »'],
  ['api/_lib/ia-en-ligne.js', "      if (!palierPayantConfirme(deps.palier)) return repondre(res, 503, PAS_PRETE);", '', 'la route ouvre sans palier payant confirmé'],
  ['api/_lib/ia-en-ligne.js', "export const palierPayantConfirme = (palier) => palier === 'payant';", "export const palierPayantConfirme = (palier) => palier !== 'gratuit';", '« rien posé » vaut palier payant'],
  ['public/legal/confidentialite.html', 'palier payant', 'palier', 'la confidentialité ne dit plus que l’absence d’entraînement tient au palier payant'],
  ['src/i18n/langues/fr/rangement.js', '"rgt.modele.b": "Télécharger",', '"rgt.modele.b": "Ajouter ma clé IA",', 'un texte redemande une clé IA'],
];

(async () => {
  console.log('audit-ia-sans-cle');
  const r = await juger(R);
  if (process.argv.includes('--mutation')) {
    let rouges = 0;
    for (const [f, de, vers, nom] of MUTATIONS) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-iasc-'));
      for (const x of ['src', 'api', 'public']) fs.cpSync(path.join(R, x), path.join(dir, x), { recursive: true });
      fs.copyFileSync(path.join(R, 'CLAUDE.md'), path.join(dir, 'CLAUDE.md'));
      const p = path.join(dir, f); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(de)) { console.log('  ? mutation introuvable : ' + nom); continue; }
      fs.writeFileSync(p, s.split(de).join(vers));   // toutes les occurrences (un texte légal peut le dire deux fois)
      let m; try { m = await juger(dir, false); } catch (e) { m = { ko: 1 }; }
      if (m.ko > 0) { rouges++; console.log(`  ✓ mutation rouge (${m.ko}) : ${nom}`); } else console.log('  ✗ mutation VERTE : ' + nom);
      fs.rmSync(dir, { recursive: true, force: true });
    }
    console.log(`mutations : ${rouges}/${MUTATIONS.length} rouges`);
    if (rouges !== MUTATIONS.length) r.ko++;
  }
  console.log(`\naudit-ia-sans-cle : ${r.ok} vert(s), ${r.ko} rouge(s)`);
  process.exit(r.ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
