#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUCUNE CLÉ DU SERVEUR NE PEUT PARTIR VERS LE NAVIGATEUR — node scripts/audit-secrets-client.cjs [--prouve] [dossier-dist]
// ═══════════════════════════════════════════════════════════════════════════
// (28 déc. 2026, revue sécurité v18) Le dépôt est PUBLIC et l'app est livrée à chaque navigateur : une clé de service
// Supabase (qui passe par-dessus la RLS), une clé Stripe, le secret d'un webhook ou une clé privée qui atteint `src/`,
// `public/`, l'extension ou le paquet construit est une clé donnée à tout le monde. `audit-secrets.cjs` cherche les
// données personnelles et quelques clés précises ; celui-ci tient la FRONTIÈRE serveur → navigateur :
//   C1  chaque `import.meta.env.X` lu par l'app (src/) est dans la liste fermée des valeurs PUBLIQUES (URL Supabase,
//       clé anon, clé de site Turnstile, et les drapeaux de Vite) ; aucun nom qui ressemble à un secret ;
//   C2  l'app (src/) ne lit jamais `process.env` (Vite le remplacerait par la valeur du serveur de construction) ;
//   C3  vite.config.js ne change pas le préfixe des variables exposées (`envPrefix`) et ne recopie aucune variable
//       secrète du serveur dans le paquet (`define`) ;
//   C4  .env.example ne propose aucune variable `VITE_…` au nom de secret (tout `VITE_…` part dans le navigateur) ;
//   C5  aucune clé écrite en clair dans src/, api/, public/, vinted-sync-extension/ : jeton Supabase d'un autre rôle
//       que `anon` (décodé, pas deviné), clé Stripe secrète ou restreinte, secret de webhook Stripe, clé AWS, jeton
//       GitHub, clé Google, clé privée PEM avec son contenu ;
//   C6  si un paquet construit est là (`dist/`, ou le dossier donné), même recherche dans ce qui est livré.
// Lignes de commentaire ignorées (elles expliquent ce qui a été retiré). Lecture seule, aucun réseau.
// --prouve : chaque mutation (un secret qui franchit la frontière) doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs');
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const DIST_ARG = process.argv.slice(2).find((a) => !a.startsWith('--'));

const ENV_PUBLIQUES = new Set(['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VITE_TURNSTILE_SITE_KEY', 'MODE', 'DEV', 'PROD', 'BASE_URL', 'SSR']);
const NOM_SECRET = /SERVICE|SECRET|PRIVATE|PASSWORD|PASSWD|STRIPE|WEBHOOK|VAPID_PRIV|TOKEN|SMTP_PASS|CLE_PRIVEE/i;
const DOSSIERS = ['src', 'api', 'public', 'vinted-sync-extension'];
const EXT_SOURCE = /\.(js|jsx|mjs|cjs|ts|tsx|html|json|css|gs)$/;

function lister(racine, sous, ext) {
  const out = [];
  const base = path.join(racine, sous);
  if (!fs.existsSync(base)) return out;
  (function marche(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) marche(p);
      else if (ext.test(e.name)) out.push(p);
    }
  })(base);
  return out;
}
const lire = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (txt) => txt.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|#|--)/.test(l)).join('\n');

// Le rôle d'un jeton JWT Supabase, lu dans sa charge (jamais deviné à son début).
function roleJwt(j) {
  const p = String(j).split('.')[1];
  if (!p) return null;
  try { const o = JSON.parse(Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); return o && typeof o === 'object' ? o : null; } catch (_) { return null; }
}
const MOTIFS = [
  ['clé Stripe secrète ou restreinte', /\b[sr]k_(live|test)_[A-Za-z0-9]{16,}/],
  ['secret de webhook Stripe', /\bwhsec_[A-Za-z0-9]{20,}/],
  ['clé AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['jeton GitHub', /\b(ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['clé Google', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['clé privée PEM avec son contenu', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----\s*(?:\\n)?[A-Za-z0-9+/]{40,}/],
];
// Ce qu'un texte livre de secret : [ [quoi, extrait] … ].
function secretsDans(txt) {
  const t = sansCommentaires(txt), trouves = [];
  for (const [nom, re] of MOTIFS) { const m = t.match(re); if (m) trouves.push([nom, m[0].slice(0, 24) + '…']); }
  for (const j of t.match(/eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g) || []) {
    const o = roleJwt(j);
    // Un jeton Supabase (porte `iss: supabase` ou `ref`) d'un autre rôle que `anon` : la clé de service, ou pire.
    if (o && (o.iss === 'supabase' || o.ref) && o.role !== 'anon') trouves.push([`jeton Supabase de rôle « ${o.role} »`, j.slice(0, 24) + '…']);
  }
  return trouves;
}

// L'ARBRE À JUGER : { chemin relatif → texte }. Les mutations n'écrivent rien sur le disque : elles changent cette carte.
function arbre() {
  const a = new Map();
  for (const d of DOSSIERS) for (const f of lister(R, d, EXT_SOURCE)) a.set(path.relative(R, f), lire(f));
  for (const f of ['vite.config.js', '.env.example']) if (fs.existsSync(path.join(R, f))) a.set(f, lire(path.join(R, f)));
  return a;
}
function paquet() {
  const d = DIST_ARG ? path.resolve(DIST_ARG) : path.join(R, 'dist');
  const a = new Map();
  for (const f of lister(d, '', /\.(js|mjs|html|map|json|css)$/)) a.set(path.relative(d, f), lire(f));
  return { dossier: d, fichiers: a };
}

function juger(a, livre) {
  const fautes = [];
  const src = [...a].filter(([f]) => f.startsWith('src' + path.sep) || f.startsWith('src/'));
  // C1
  const env = new Map();
  for (const [f, t] of src) for (const m of sansCommentaires(t).matchAll(/import\.meta\.env\.([A-Za-z_][A-Za-z0-9_]*)/g)) if (!env.has(m[1])) env.set(m[1], f);
  const horsListe = [...env].filter(([n]) => !ENV_PUBLIQUES.has(n) || NOM_SECRET.test(n));
  if (horsListe.length) fautes.push(['C1', `variables lues par l'app hors de la liste publique : ${horsListe.map(([n, f]) => `${n} (${f})`).join(', ')}`]);
  if (!env.has('VITE_SUPABASE_ANON_KEY')) fautes.push(['C1', "l'app ne lit plus VITE_SUPABASE_ANON_KEY : le contrôle ne mesure plus la bonne chose"]);
  // C2
  const pe = src.filter(([, t]) => /\bprocess\.env\b/.test(sansCommentaires(t))).map(([f]) => f);
  if (pe.length) fautes.push(['C2', `process.env lu dans l'app : ${pe.join(', ')}`]);
  // C3
  const vc = sansCommentaires(a.get('vite.config.js') || '');
  if (!vc) fautes.push(['C3', 'vite.config.js introuvable']);
  if (/\benvPrefix\s*:/.test(vc)) fautes.push(['C3', 'vite.config.js change envPrefix : des variables du serveur partiraient dans le paquet']);
  const recopies = [...vc.matchAll(/process\.env\.([A-Z0-9_]+)/g)].map((m) => m[1]).filter((n) => NOM_SECRET.test(n) || /SUPABASE_KEY|SERVICE/.test(n));
  if (recopies.length) fautes.push(['C3', `vite.config.js lit une variable secrète : ${[...new Set(recopies)].join(', ')}`]);
  // C4
  const ex = a.get('.env.example') || '';
  const vitesSecrets = [...ex.matchAll(/^\s*(VITE_[A-Z0-9_]+)\s*=/gm)].map((m) => m[1]).filter((n) => NOM_SECRET.test(n));
  if (vitesSecrets.length) fautes.push(['C4', `.env.example propose une variable VITE_ au nom de secret : ${vitesSecrets.join(', ')}`]);
  // C5
  for (const [f, t] of a) { if (f === '.env.example') continue; for (const [nom, ext] of secretsDans(t)) fautes.push(['C5', `${nom} écrit dans ${f} (${ext})`]); }
  // C6
  for (const [f, t] of livre) for (const [nom, ext] of secretsDans(t)) fautes.push(['C6', `${nom} dans le paquet livré : ${f} (${ext})`]);
  return { fautes, env };
}

const A = arbre();
const P = paquet();
const { fautes, env } = juger(A, P.fichiers);
const parRegle = (r) => fautes.filter(([x]) => x === r);
let ko = 0;
const dit = (c, l, d = '') => { if (c) console.log('✅ ' + l); else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
dit(A.size > 500, `arbre lu (${A.size} fichiers de ${DOSSIERS.join(', ')})`);
for (const [r, l] of [
  ['C1', `C1 l'app ne lit que des variables publiques (${[...env.keys()].sort().join(', ')})`],
  ['C2', 'C2 l’app ne lit jamais process.env'],
  ['C3', 'C3 vite.config.js garde le préfixe VITE_ et ne recopie aucun secret'],
  ['C4', 'C4 .env.example ne propose aucun secret en VITE_'],
  ['C5', 'C5 aucune clé du serveur écrite dans src/, api/, public/, l’extension'],
]) dit(parRegle(r).length === 0, l, parRegle(r).map((x) => x[1]).join(' · ').slice(0, 900));
if (P.fichiers.size) dit(parRegle('C6').length === 0, `C6 le paquet construit (${P.fichiers.size} fichiers, ${path.relative(R, P.dossier) || P.dossier}) ne livre aucune clé`, parRegle('C6').map((x) => x[1]).join(' · ').slice(0, 900));
else console.log(`ℹ️  C6 aucun paquet construit dans ${P.dossier} : lancer après \`vite build\` (ou donner le dossier) pour juger ce qui est livré`);

if (PROUVE) {
  // Des jetons FABRIQUÉS ici (aucun n'est écrit dans le dépôt) : la même forme qu'une vraie clé Supabase.
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const jeton = (role) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ iss: 'supabase', ref: 'banc0000000000000000', role, iat: 1, exp: 2 })}.${'s'.repeat(43)}`;
  const premierSrc = [...A.keys()].find((f) => /^src[\\/].*\.jsx?$/.test(f));
  const premierApi = [...A.keys()].find((f) => /^api[\\/].*\.js$/.test(f));
  const premierExt = [...A.keys()].find((f) => /^vinted-sync-extension[\\/].*\.js$/.test(f));
  const MUT = [
    ['C1', 'l’app lit la clé de service', (a) => a.set(premierSrc, a.get(premierSrc) + '\nconst k = import.meta.env.VITE_SUPABASE_SERVICE_KEY;\n')],
    ['C1', 'l’app lit une variable inconnue', (a) => a.set(premierSrc, a.get(premierSrc) + '\nconst k = import.meta.env.VITE_AUTRE;\n')],
    ['C2', 'l’app lit process.env', (a) => a.set(premierSrc, a.get(premierSrc) + '\nconst k = process.env.SUPABASE_SERVICE_KEY;\n')],
    ['C3', 'vite.config.js ouvre tous les préfixes', (a) => a.set('vite.config.js', a.get('vite.config.js').replace(/define\s*:/, "envPrefix: '',\n  define:"))],
    ['C3', 'vite.config.js recopie la clé de service', (a) => a.set('vite.config.js', a.get('vite.config.js').replace(/define\s*:\s*\{/, 'define: { __K__: JSON.stringify(process.env.SUPABASE_SERVICE_KEY),'))],
    ['C4', '.env.example propose VITE_STRIPE_SECRET_KEY', (a) => a.set('.env.example', a.get('.env.example') + '\nVITE_STRIPE_SECRET_KEY=\n')],
    ['C5', 'un jeton service_role écrit dans api/', (a) => a.set(premierApi, a.get(premierApi) + `\nconst K = '${jeton('service_role')}';\n`)],
    ['C5', 'une clé Stripe dans l’extension', (a) => a.set(premierExt, a.get(premierExt) + `\nconst S = 'sk_${'live'}_${'A'.repeat(24)}';\n`)],
    ['C5', 'un secret de webhook dans public/', (a) => a.set('public/zz-mutation.js', `const W = 'whsec_${'B'.repeat(32)}';`)],
    ['C5', 'une clé privée PEM dans api/', (a) => a.set(premierApi, a.get(premierApi) + `\nconst P = '-----BEGIN PRIVATE KEY-----\\n${'M'.repeat(64)}';\n`)],
  ];
  const MUT_PAQUET = [
    ['C6', 'le paquet livre un jeton service_role', (p) => p.set('assets/zz.js', `var k="${jeton('service_role')}";`)],
    ['C6', 'le paquet livre une clé Stripe', (p) => p.set('assets/zz.js', `var k="rk_live_${'C'.repeat(24)}";`)],
  ];
  // Témoins : ce qui DOIT rester vert (la clé anon est publique par nature ; un commentaire explique, il ne livre pas).
  const TEMOINS = [
    ['la clé anon dans api/', (a) => a.set(premierApi, a.get(premierApi) + `\nconst A = '${jeton('anon')}';\n`)],
    ['un secret cité en commentaire', (a) => a.set(premierApi, a.get(premierApi) + `\n// ex. sk_live_${'D'.repeat(24)}\n`)],
  ];
  console.log('\n--prouve');
  for (const [regle, nom, f] of MUT) {
    const a = new Map(A); f(a);
    const r = juger(a, P.fichiers).fautes.filter(([x]) => x === regle);
    dit(r.length > 0, `mutation « ${nom} » ⇒ ${regle} rouge`);
  }
  for (const [regle, nom, f] of MUT_PAQUET) {
    const p = new Map(P.fichiers); f(p);
    const r = juger(A, p).fautes.filter(([x]) => x === regle);
    dit(r.length > 0, `mutation « ${nom} » ⇒ ${regle} rouge`);
  }
  for (const [nom, f] of TEMOINS) {
    const a = new Map(A); f(a);
    dit(juger(a, P.fichiers).fautes.length === fautes.length, `témoin « ${nom} » reste vert`);
  }
}

console.log(ko ? `\n${ko} rouge(s).` : '\nAucune clé du serveur ne franchit la frontière du navigateur.');
process.exit(ko ? 1 : 0);
