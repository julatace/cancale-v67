// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : TROIS MINEURS DE LA REVUE API-SÉCURITÉ (29 déc., n° 20, 24, 31)
//        node scripts/audit-revue-api-mineurs.cjs
// ═══════════════════════════════════════════════════════════════════════════
//   M1 (n° 20) `attendAuNouveauPoint` juge la limite au jour de PARIS de l'e-mail (EXÉCUTÉ) : un e-mail de 0 h 40 le 5 déc.
//      à Paris (23 h 40 UTC le 4) avec une limite au 4 ⇒ le colis n'attend plus au point ;
//   M2 (n° 24) la page « Discord vérifié » (min-height:100vh + padding) mesure en border-box : aucun défilement de 32 px ;
//   P  (n° 13) un refus de pause d'abonnement se dit dans la langue de l'écran, par son code (jamais la phrase du serveur) ;
//   M3 (n° 31) api/vinted-refresh.js : au-delà de REFRESH_MAX_COMPTES, un ordre TOTAL (jetons qui expirent le plus tôt, puis
//      le n° du compte) posé AVANT la coupe — EXÉCUTÉ : 30 comptes, la route renouvelle les 25 dont le jeton expire le plus tôt.
'use strict';
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
(async () => {
  const E = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'etat-colis-email.js')).href);
  const sujet = 'Important : Changement de votre point Pickup pour votre colis';
  const tard = E.attendAuNouveauPoint({ sujet, code: '123456', limite: '2026-12-04', le: '2026-12-04T23:40:00Z' });
  const avant = E.attendAuNouveauPoint({ sujet, code: '123456', limite: '2026-12-04', le: '2026-12-04T20:00:00Z' });
  dit(tard === false && avant === true, 'M1 la limite se juge au jour de Paris de l’e-mail (0 h 40 le 5 ⇒ limite du 4 passée ; 21 h le 4 ⇒ attend)', `${tard} ${avant}`);
  const disc = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'discord.js'), 'utf8');
  const styles = disc.match(/<style>[^']*min-height:100vh[^']*/g) || [];
  dit(styles.length > 0 && styles.every((s) => !/padding/.test(s) || /\*\{box-sizing:border-box\}/.test(s)), 'M2 la page Discord (100vh + padding) mesure en border-box', String(styles.length));
  // M3 : la vraie route, une fausse base de 30 comptes.
  process.env.SUPABASE_URL = 'https://base.exemple'; process.env.SUPABASE_SERVICE_KEY = 'cle-service'; process.env.VITE_SUPABASE_URL = 'https://base.exemple';
  const OWNER = '11111111-1111-4111-8111-111111111111';
  const jwt = (exp) => 'x.' + Buffer.from(JSON.stringify({ exp })).toString('base64url') + '.y';
  const maintenant = Math.floor(Date.now() / 1000);
  // id 1..30 ; le jeton expire d'autant plus TARD que le n° est petit : les 25 plus pressés sont 6..30.
  const comptes = Array.from({ length: 30 }, (_, i) => ({ owner: OWNER, vinted_user_id: String(i + 1), access_token: jwt(maintenant - 1000 + (30 - i) * 10), refresh_token: 'r' + (i + 1) }));
  const touches = new Set();
  global.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url));
    if (/\/auth\/v1\/user/.test(u)) return new Response(JSON.stringify({ id: OWNER }), { status: 200 });
    if (/vinted_accounts\?select=\*/.test(u)) return new Response(JSON.stringify(comptes), { status: 200 });
    const m = /vinted_user_id=eq\.(\d+)/.exec(u); if (m) touches.add(m[1]);
    if (/vinted\.(fr|com)/.test(u)) return new Response('{}', { status: 500 });
    return new Response('[]', { status: 200 });
  };
  let corps = null;
  try {
    const h = (await import(pathToFileURL(path.join(RACINE, 'api', 'vinted-refresh.js')).href)).default;
    const res = { code: 0, h: {}, status(n) { this.code = n; return this; }, json(x) { corps = x; return this; }, setHeader(k, v) { this.h[k] = v; }, end() { return this; } };
    await h({ method: 'POST', headers: { authorization: 'Bearer a.b.c' }, query: {}, body: {} }, res);
  } catch (e) { corps = { erreur: e.message }; }
  const saute = corps && Array.isArray(corps.summary) ? corps.summary.filter((x) => x.action === 'skip_trop_de_comptes').map((x) => x.id).sort((a, b) => a - b) : null;
  dit(Array.isArray(saute) && saute.join(',') === '1,2,3,4,5', 'M3 30 comptes : les 5 sautés sont ceux dont le jeton expire le plus TARD (ordre total, jamais celui de la base)', JSON.stringify(saute || corps).slice(0, 160));
  // P (n° 13, important) : un refus de pause se dit dans la langue de l'écran, par son code — jamais la phrase française du serveur.
  const reg = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Reglages.jsx'), 'utf8');
  dit(!/setMsg\(r\.message \|\| tr\('abopause\.erreur'\)\)/.test(reg), 'P l’écran Abonnement n’affiche plus la phrase française du serveur avant la traduction (pause, reprise)');
  const bloc = (reg.match(/const REFUS_PAUSE = \{[^}]*\};\nconst phraseRefusPause = [^\n]*/) || [''])[0];
  const pa = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'pause-abonnement.js'), 'utf8');
  const PA = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'pause-abonnement.js')).href);
  const codes = new Set([...Object.keys(PA.PHRASES_PAUSE || {}), ...[...pa.matchAll(/(?:erreur|raison): '([a-z-]+)'/g)].map((m) => m[1])].filter((c) => !['pas-su', 'session', 'mois', 'base-injoignable', 'stripe', 'pause'].includes(c)));
  let phrase = null;
  if (bloc) { try { phrase = new Function('tr', bloc + '\nreturn phraseRefusPause;')((k) => k); } catch (_) { phrase = null; } }
  const dicos = {}; for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = fs.readFileSync(path.join(RACINE, 'src', 'i18n', 'langues', l, 'abonnementPause.js'), 'utf8'); dicos[l] = new Set([...t.matchAll(/"([^"]+)":/g)].map((m) => m[1])); }
  const manque = [];
  for (const c of codes) { const k = phrase ? phrase({ raison: c }) : null; if (!k || k === 'abopause.erreur' || !Object.values(dicos).every((d) => d.has(k))) manque.push(c + '→' + k); }
  dit(phrase && codes.size >= 9 && !manque.length && phrase({ erreur: 'stripe' }) === 'abopause.erreur' && phrase({ raison: 'pas-su' }) === 'abopause.erreur', `P chaque refus du serveur (${codes.size} codes) a SA phrase dans les 5 langues ; « pas su » ⇒ « Rien n’a changé, réessaie »`, manque.join(' '));
  console.log(ko ? `\n❌ audit-revue-api-mineurs : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-revue-api-mineurs : ${ok} vert(s), 0 rouge`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
