// ═══════════════════════════════════════════════════════════════════════════
// (29 déc., revue sécurité v18) LES PORTES REFERMÉES DU JOUR — exécutées quand c'est une route, relues sinon :
//   S1 aucun fichier du dépôt (PUBLIC) ne nomme une base Firebase (les trois scripts morts de juin sont retirés) ;
//   S2 la clé des e-mails entrants ne s'accepte plus dans l'adresse (`?key=`) : EXÉCUTÉ, la bonne clé en `?key=` ⇒ 401,
//      la même en en-tête ⇒ passe la porte ;
//   S3 une erreur de la route eBay ne renvoie plus le message interne au navigateur (`detail: e.message`).
// Aucune donnée réelle.
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ko = 0, okn = 0;
const ok = (c, m, d) => { if (c) okn++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || !d ? '' : ' — ' + d}`); };
(async () => {
  // S1
  let fichiers = [];
  try { fichiers = cp.execSync('git ls-files -z', { cwd: R, maxBuffer: 1 << 26 }).toString().split('\0').filter(Boolean); } catch (_) { fichiers = []; }
  const nomment = fichiers.filter((f) => !/node_modules|\.(?:png|jpe?g|gif|zip|xpi|pdf|woff2?|ico|webp)$/i.test(f) && f !== 'scripts/audit-securite-29dec.cjs').filter((f) => {
    try { return /firebasedatabase\.app|firebaseio\.com/i.test(fs.readFileSync(path.join(R, f), 'utf8')); } catch (_) { return false; }
  });
  ok(fichiers.length > 100 && nomment.length === 0, 'S1 aucun fichier du dépôt ne nomme une base Firebase', nomment.join(', '));
  // S2
  process.env.EMAIL_INBOUND_SECRET = 'cle-banc-securite-29dec';
  process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'service-banc';
  global.fetch = async () => new Response('[]', { status: 503 });
  const res = () => { const r = { code: null }; r.status = (c) => { r.code = c; return r; }; r.json = () => r; r.setHeader = () => {}; r.send = () => r; r.end = () => r; return r; };
  let inbound;
  try { inbound = (await import('file://' + path.join(R, 'api', 'email-inbound.js'))).default; } catch (e) { ok(false, 'S2 api/email-inbound.js se charge', e.message); }
  if (inbound) {
    const r1 = res(); await inbound({ method: 'POST', query: { key: process.env.EMAIL_INBOUND_SECRET }, headers: {}, body: {} }, r1);
    const r2 = res(); await inbound({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': process.env.EMAIL_INBOUND_SECRET }, body: {} }, r2);
    ok(r1.code === 401 && r2.code !== 401, 'S2 la bonne clé dans l’adresse (?key=) est refusée (401) ; dans l’en-tête, elle passe la porte', `?key= → ${r1.code} · en-tête → ${r2.code}`);
  }
  // S3
  const eb = fs.readFileSync(path.join(R, 'api', 'ebay.js'), 'utf8');
  ok(!/\.json\(\{[^}]*detail: String\(\(e && e\.message\)/.test(eb), 'S3 la route eBay ne renvoie plus le message interne d’une exception au navigateur');
  // S4 (relu) l'app ne remet plus de session par `window.postMessage` (entendu par tout script de contenu) et renouvelle son
  //    jeton avant de demander une session pour l'extension (le serveur refuse un jeton de plus de 15 min).
  const app = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  const posteSession = /postMessage\(\{\s*__vmr:\s*'session',\s*session:\s*neuve/.test(app);
  const garde = /const SESSION_PAR_LA_PAGE = false;\s*\nasync function sessionParLaPage\([^)]*\) \{\s*\n\s*if \(!SESSION_PAR_LA_PAGE\) return;/.test(app);
  ok(!posteSession || garde, 'S4 la page ne poste plus de session neuve par window.postMessage (chemin d’avant la 5.171 éteint)');
  const appels = app.split("fetch('/api/compte?mode=session-extension'").length - 1;
  const avecJeton = (app.match(/const jeton = await jetonPourSessionExt\(s\);\s*\n\s*try \{ r = await fetch\('\/api\/compte\?mode=session-extension'[^\n]*Bearer \$\{jeton\}/g) || []).length;
  ok(appels > 0 && appels === avecJeton, 'S4 chaque demande de session pour l’extension part avec un jeton renouvelé s’il a plus de 10 min', `${avecJeton}/${appels}`);
  console.log(ko ? `\n❌ audit-securite-29dec : ${ko} rouge(s), ${okn} vert(s)` : `\n✅ audit-securite-29dec : ${okn} verts`);
  process.exit(ko ? 1 : 0);
})();
